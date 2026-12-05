<?php

namespace App\Http\Controllers\Api\Agen;

use App\Exceptions\GeminiException;
use App\Http\Controllers\Controller;
use App\Models\MateriKegiatan;
use App\Services\GeminiService;
use App\Services\JatahAgenService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class AgenTanyaMateriController extends Controller
{
    private const FITUR = 'tanya_jawab_materi';

    private const MAX_KARAKTER_MATERI = 15000;

    /**
     * POST /api/agen/tanya-materi
     * Fitur tanya jawab berbasis materi kegiatan yang telah diekstraksi.
     * Akses: Anggota, Pengurus, Mentor, Admin.
     */
    public function ask(Request $request, GeminiService $gemini, JatahAgenService $jatahService): JsonResponse
    {
        $user = $request->user();

        // 1. Cek wewenang role: anggota, pengurus, mentor, admin
        $role = is_string($user->role) ? $user->role : $user->role->value;
        if (! in_array($role, ['admin', 'mentor', 'pengurus', 'anggota'], true)) {
            return response()->json([
                'message' => 'Anda tidak memiliki hak akses untuk menggunakan fitur ini.',
            ], 403);
        }

        // 2. Validasi input
        $validated = $request->validate([
            'materi_id' => ['required', 'integer', 'exists:materi_kegiatan,id'],
            'pertanyaan' => ['required', 'string', 'min:3', 'max:1000'],
        ], [
            'materi_id.required' => 'Materi kegiatan wajib dipilih.',
            'materi_id.exists' => 'Materi kegiatan tidak ditemukan.',
            'pertanyaan.required' => 'Pertanyaan wajib diisi.',
            'pertanyaan.min' => 'Pertanyaan terlalu singkat, minimal 3 karakter.',
            'pertanyaan.max' => 'Pertanyaan maksimal 1000 karakter.',
        ]);

        /** @var MateriKegiatan $materi */
        $materi = MateriKegiatan::with(['teksEkstraksi' => function ($q) {
            $q->orderBy('urutan');
        }])->findOrFail($validated['materi_id']);

        // 3. Validasi status ekstraksi materi
        if ($materi->status_ekstraksi !== 'selesai') {
            $statusTeks = match ($materi->status_ekstraksi) {
                'proses' => 'sedang diproses',
                'gagal' => 'gagal diproses',
                default => 'belum diekstraksi',
            };

            return response()->json([
                'message' => "Materi ini belum siap untuk tanya jawab karena status ekstraksi: {$statusTeks}.",
                'status_ekstraksi' => $materi->status_ekstraksi,
            ], 422);
        }

        // 4. Kumpulkan teks isi materi (maksimal 15.000 karakter)
        $isiGabungan = $materi->teksEkstraksi->pluck('isi')->implode("\n\n");
        $isiGabungan = trim($isiGabungan);

        if (empty($isiGabungan)) {
            return response()->json([
                'message' => 'Materi ini belum memiliki teks yang dapat dianalisis.',
            ], 422);
        }

        if (mb_strlen($isiGabungan) > self::MAX_KARAKTER_MATERI) {
            $isiMateri = mb_substr($isiGabungan, 0, self::MAX_KARAKTER_MATERI)."\n... [teks dipotong untuk efisiensi batas konteks]";
        } else {
            $isiMateri = $isiGabungan;
        }

        // 5. Cek jatah harian SEBELUM memanggil GeminiService
        if (! $jatahService->bolehPakai($user, self::FITUR)) {
            return response()->json([
                'message' => 'Batas pemakaian harian untuk fitur "Tanya Jawab Materi" telah tercapai. Jatah akan direset besok.',
                'jenis_fitur' => self::FITUR,
                'sisa_jatah' => 0,
            ], 429);
        }

        // 6. Susun Prompt dengan instruksi ketat anti-halusinasi
        $judulMateri = $materi->judul;
        $pertanyaan = trim($validated['pertanyaan']);

        $prompt = <<<PROMPT
Kamu adalah asisten tutor belajar untuk ekstrakurikuler sekolah FKTP.
Tugasmu adalah menjawab pertanyaan pengguna HANYA berdasarkan isi teks materi kegiatan yang disediakan di bawah ini.

Judul Materi: {$judulMateri}

--- ISI TEKS MATERI ---
{$isiMateri}
--- AKHIR ISI TEKS MATERI ---

Pertanyaan Pengguna:
{$pertanyaan}

ATURAN WAJIB (SANGAT KETAT):
1. Jawablah pertanyaan HANYA berdasarkan informasi yang secara tersurat atau tersirat ada di dalam isi materi di atas.
2. JANGAN PERNAH menambahkan pengetahuan umum, asumsi, atau informasi dari luar teks materi ini.
3. Jika jawaban dari pertanyaan tersebut TIDAK ADA dalam materi di atas, kamu WAJIB menjawab dengan jujur dan lugas: "Informasi tersebut tidak ditemukan dalam materi ini." (boleh ditambahkan saran topik yang relevan jika ada di materi).
4. Jika ada bagian dalam materi yang menjelaskan jawabannya, sertakan kutipan singkat atau rujukan dari teks materi tersebut untuk memperkuat penjelasanmu.
5. Gunakan bahasa Indonesia yang jelas, ramah, edukatif, dan mudah dipahami siswa.
PROMPT;

        try {
            // Panggil GeminiService
            $result = $gemini->generate($prompt, ['thinking' => false]);

            // Catat pemakaian jatah SETELAH respons sukses
            $jatahService->catatPemakaian($user, self::FITUR);

            return response()->json([
                'message' => 'Jawaban berhasil diperoleh dari materi.',
                'data' => [
                    'materi_id' => $materi->id,
                    'judul_materi' => $materi->judul,
                    'pertanyaan' => $pertanyaan,
                    'jawaban' => $result['text'],
                    'sisa_jatah' => $jatahService->sisaJatah($user, self::FITUR),
                    'token_usage' => $result['usage'],
                ],
            ]);
        } catch (GeminiException $e) {
            return response()->json([
                'message' => 'Gagal memproses tanya jawab dengan Agen: '.$e->getMessage(),
            ], 502);
        } catch (Throwable $e) {
            return response()->json([
                'message' => 'Terjadi kesalahan sistem saat memproses pertanyaan materi.',
            ], 500);
        }
    }
}
