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

class AgenKuisMateriController extends Controller
{
    private const FITUR = 'kuis';

    private const MAX_KARAKTER_MATERI = 15000;

    /**
     * POST /api/agen/kuis-materi
     * Membuat kuis pilihan ganda berbasis materi kegiatan yang telah diekstraksi.
     * Akses: Anggota, Pengurus, Mentor, Admin.
     */
    public function generate(Request $request, GeminiService $gemini, JatahAgenService $jatahService): JsonResponse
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
            'jumlah_soal' => ['nullable', 'integer', 'min:1', 'max:10'],
        ], [
            'materi_id.required' => 'Materi kegiatan wajib dipilih.',
            'materi_id.exists' => 'Materi kegiatan tidak ditemukan.',
            'jumlah_soal.min' => 'Jumlah soal minimal 1.',
            'jumlah_soal.max' => 'Jumlah soal maksimal 10.',
        ]);

        $jumlahSoal = (int) ($validated['jumlah_soal'] ?? 5);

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
                'message' => "Materi ini belum siap dibuat kuis karena status ekstraksi: {$statusTeks}.",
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
                'message' => 'Batas pemakaian harian untuk fitur "Bikin Kuis Materi" telah tercapai. Jatah akan direset besok.',
                'jenis_fitur' => self::FITUR,
                'sisa_jatah' => 0,
            ], 429);
        }

        // 6. Susun Prompt pembuatan kuis dengan format JSON terstruktur
        $judulMateri = $materi->judul;

        $prompt = <<<PROMPT
Kamu adalah asisten pembuat modul kuis edukatif untuk ekstrakurikuler sekolah FKTP.
Tugasmu adalah membuat {$jumlahSoal} soal pilihan ganda berdasarkan isi teks materi kegiatan di bawah ini.

Judul Materi: {$judulMateri}

--- ISI TEKS MATERI ---
{$isiMateri}
--- AKHIR ISI TEKS MATERI ---

ATURAN WAJIB:
1. Buatlah tepat {$jumlahSoal} butir soal pilihan ganda dengan 4 opsi jawaban (A, B, C, D).
2. Semua soal HANYA boleh bersumber dari isi teks materi di atas. JANGAN membuat soal di luar konteks materi.
3. Kunci jawaban (jawaban_benar) harus tepat satu opsi ('A', 'B', 'C', atau 'D').
4. Sertakan penjelasan singkat mengapa opsi tersebut benar berdasarkan materi.
5. Format jawaban WAJIB berupa JSON array murni tanpa markdown, tanpa backticks, dan tanpa teks pengantar apapun.

Format JSON:
[
  {
    "nomor": 1,
    "pertanyaan": "Teks pertanyaan di sini?",
    "pilihan": {
      "A": "Pilihan A",
      "B": "Pilihan B",
      "C": "Pilihan C",
      "D": "Pilihan D"
    },
    "jawaban_benar": "A",
    "penjelasan": "Penjelasan mengapa jawaban A benar berdasarkan materi."
  }
]
PROMPT;

        try {
            // Panggil GeminiService
            $result = $gemini->generate($prompt, ['thinking' => false]);

            // Ekstrak dan parse JSON secara aman
            $soalList = $this->parseKuisJson($result['text']);

            // Catat pemakaian jatah SETELAH sukses
            $jatahService->catatPemakaian($user, self::FITUR);

            return response()->json([
                'message' => 'Kuis berhasil dibuat dari materi.',
                'data' => [
                    'materi_id' => $materi->id,
                    'judul_materi' => $materi->judul,
                    'jumlah_soal' => count($soalList),
                    'soal' => $soalList,
                    'sisa_jatah' => $jatahService->sisaJatah($user, self::FITUR),
                    'token_usage' => $result['usage'],
                ],
            ]);
        } catch (GeminiException $e) {
            return response()->json([
                'message' => 'Gagal membuat kuis dengan Agen: '.$e->getMessage(),
            ], 502);
        } catch (Throwable $e) {
            return response()->json([
                'message' => 'Terjadi kesalahan sistem saat memproses kuis materi.',
            ], 500);
        }
    }

    /**
     * Parse dan sanitasi JSON hasil pembuatan kuis dari Gemini.
     *
     * @return array<int, array<string, mixed>>
     *
     * @throws GeminiException
     */
    private function parseKuisJson(string $rawText): array
    {
        $text = trim($rawText);

        // Bersihkan pembungkus markdown ```json ... ``` jika ada
        if (str_starts_with($text, '```')) {
            $text = preg_replace('/^```(?:json)?\s*/i', '', $text);
            $text = preg_replace('/\s*```$/', '', $text);
            $text = trim($text);
        }

        // Cari substring array JSON dari '[' pertama hingga ']' terakhir
        $start = strpos($text, '[');
        $end = strrpos($text, ']');

        if ($start !== false && $end !== false && $end > $start) {
            $text = substr($text, $start, $end - $start + 1);
        }

        $decoded = json_decode($text, true);

        if (! is_array($decoded) || empty($decoded)) {
            throw new GeminiException('Format kuis dari Agen tidak valid atau tidak dapat diuraikan.');
        }

        // Validasi struktur setiap butir soal
        $sanitized = [];
        $no = 1;
        foreach ($decoded as $item) {
            if (! is_array($item) || empty($item['pertanyaan']) || empty($item['pilihan']) || empty($item['jawaban_benar'])) {
                continue;
            }

            $pilihan = $item['pilihan'];
            if (! is_array($pilihan) || ! isset($pilihan['A'], $pilihan['B'], $pilihan['C'], $pilihan['D'])) {
                continue;
            }

            $jawabanBenar = strtoupper(trim((string) $item['jawaban_benar']));
            if (! in_array($jawabanBenar, ['A', 'B', 'C', 'D'], true)) {
                // Jika jawaban benar berupa teks opsi, coba cocokkan
                $matched = null;
                foreach (['A', 'B', 'C', 'D'] as $opt) {
                    if (strcasecmp(trim($pilihan[$opt]), trim((string) $item['jawaban_benar'])) === 0) {
                        $matched = $opt;
                        break;
                    }
                }
                $jawabanBenar = $matched ?? 'A';
            }

            $sanitized[] = [
                'nomor' => $no++,
                'pertanyaan' => trim((string) $item['pertanyaan']),
                'pilihan' => [
                    'A' => trim((string) $pilihan['A']),
                    'B' => trim((string) $pilihan['B']),
                    'C' => trim((string) $pilihan['C']),
                    'D' => trim((string) $pilihan['D']),
                ],
                'jawaban_benar' => $jawabanBenar,
                'penjelasan' => trim((string) ($item['penjelasan'] ?? 'Kunci jawaban bersumber dari modul materi.')),
            ];
        }

        if (empty($sanitized)) {
            throw new GeminiException('Agen tidak menghasilkan butir soal kuis yang terstruktur dengan benar.');
        }

        return $sanitized;
    }
}
