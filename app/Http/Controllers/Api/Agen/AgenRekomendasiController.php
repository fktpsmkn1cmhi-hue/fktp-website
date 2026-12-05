<?php

namespace App\Http\Controllers\Api\Agen;

use App\Exceptions\GeminiException;
use App\Http\Controllers\Controller;
use App\Models\Kegiatan;
use App\Models\MateriKegiatan;
use App\Services\GeminiService;
use App\Services\JatahAgenService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class AgenRekomendasiController extends Controller
{
    private const FITUR = 'rekomendasi';

    /**
     * GET /api/agen/rekomendasi-kegiatan
     * Memberikan 2-3 rekomendasi kegiatan berikutnya berdasarkan riwayat kegiatan.
     * Akses: Mentor dan Admin.
     */
    public function kegiatan(Request $request, GeminiService $gemini, JatahAgenService $jatahService): JsonResponse
    {
        $user = $request->user();

        // 1. Otorisasi role: mentor dan admin
        $role = is_string($user->role) ? $user->role : $user->role->value;
        if (! in_array($role, ['admin', 'mentor'], true)) {
            return response()->json([
                'message' => 'Hanya mentor dan admin yang memiliki wewenang untuk melihat rekomendasi kegiatan.',
            ], 403);
        }

        // 2. Cek jatah harian SEBELUM memanggil GeminiService
        if (! $jatahService->bolehPakai($user, self::FITUR)) {
            return response()->json([
                'message' => 'Batas pemakaian harian untuk fitur "Rekomendasi" telah tercapai. Jatah akan direset besok.',
                'jenis_fitur' => self::FITUR,
                'sisa_jatah' => 0,
            ], 429);
        }

        // 3. Ambil riwayat kegiatan yang ada (judul, kategori, tanggal)
        $kegiatanList = Kegiatan::with('kategori')
            ->latest('tanggal_mulai')
            ->take(10)
            ->get();

        if ($kegiatanList->isNotEmpty()) {
            $riwayatTeks = $kegiatanList->map(function ($k) {
                $tgl = $k->tanggal_mulai ? $k->tanggal_mulai->format('d/m/Y') : '-';
                $kat = $k->kategori?->nama ?: 'Umum';

                return "- {$k->nama_kegiatan} (Kategori: {$kat}, Tanggal: {$tgl})";
            })->implode("\n");
        } else {
            $riwayatTeks = '(Belum ada kegiatan yang tercatat sebelumnya di sistem. Berikan usulan kegiatan dasar/orientasi yang menarik untuk ekstrakurikuler sekolah FKTP).';
        }

        $prompt = <<<PROMPT
Kamu adalah asisten organisasi FKTP (Forum Kancah Teknologi Pembangunan Bandung), ekstrakurikuler sekolah.
Tugasmu adalah menganalisis riwayat kegiatan ekstrakurikuler berikut dan memberikan 2-3 saran kegiatan berikutnya yang relevan, edukatif, dan menarik bagi siswa.

Riwayat Kegiatan Sebelumnya:
{$riwayatTeks}

Instruksi:
1. Berikan tepat 2 sampai 3 rekomendasi kegiatan berikutnya.
2. Format balasan WAJIB berupa JSON murni dengan format array of objects:
[
  {
    "judul": "Nama kegiatan yang diusulkan",
    "alasan": "Alasan singkat mengapa kegiatan ini direkomendasikan"
  }
]
3. DILARANG menambahkan teks pengantar, penutup, atau tanda markdown di luar format JSON tersebut.
PROMPT;

        try {
            $result = $gemini->generate($prompt, ['thinking' => false]);
            $rekomendasi = $this->parseJsonRecommendations($result['text']);

            // Catat pemakaian jatah setelah berhasil
            $jatahService->catatPemakaian($user, self::FITUR);

            return response()->json([
                'message' => 'Rekomendasi kegiatan berhasil dibuat oleh Agen.',
                'data' => [
                    'rekomendasi' => $rekomendasi,
                    'sisa_jatah' => $jatahService->sisaJatah($user, self::FITUR),
                    'token_usage' => $result['usage'],
                ],
            ]);
        } catch (GeminiException $e) {
            return response()->json([
                'message' => 'Gagal mendapatkan rekomendasi kegiatan dari Agen: '.$e->getMessage(),
            ], 502);
        } catch (Throwable $e) {
            return response()->json([
                'message' => 'Terjadi kesalahan sistem saat memproses rekomendasi kegiatan.',
            ], 500);
        }
    }

    /**
     * GET /api/agen/rekomendasi-materi
     * Memberikan 2-3 rekomendasi materi berikutnya berdasarkan riwayat materi yang diunggah.
     * Akses: Pengurus dan Admin.
     */
    public function materi(Request $request, GeminiService $gemini, JatahAgenService $jatahService): JsonResponse
    {
        $user = $request->user();

        // 1. Otorisasi role: pengurus dan admin
        $role = is_string($user->role) ? $user->role : $user->role->value;
        if (! in_array($role, ['admin', 'pengurus'], true)) {
            return response()->json([
                'message' => 'Hanya pengurus dan admin yang memiliki wewenang untuk melihat rekomendasi materi.',
            ], 403);
        }

        // 2. Cek jatah harian SEBELUM memanggil GeminiService
        if (! $jatahService->bolehPakai($user, self::FITUR)) {
            return response()->json([
                'message' => 'Batas pemakaian harian untuk fitur "Rekomendasi" telah tercapai. Jatah akan direset besok.',
                'jenis_fitur' => self::FITUR,
                'sisa_jatah' => 0,
            ], 429);
        }

        // 3. Ambil riwayat materi kegiatan (judul, kategori, tanggal dibuat)
        $materiList = MateriKegiatan::latest()
            ->take(10)
            ->get();

        if ($materiList->isNotEmpty()) {
            $riwayatTeks = $materiList->map(function ($m) {
                $tgl = $m->created_at ? $m->created_at->format('d/m/Y') : '-';
                $kat = $m->kategori ?: 'Umum';

                return "- {$m->judul} (Kategori: {$kat}, Diunggah: {$tgl})";
            })->implode("\n");
        } else {
            $riwayatTeks = '(Belum ada modul materi yang diunggah sebelumnya di sistem. Berikan usulan materi dasar yang esensial untuk anggota ekstrakurikuler sekolah FKTP).';
        }

        $prompt = <<<PROMPT
Kamu adalah asisten organisasi FKTP (Forum Kancah Teknologi Pembangunan Bandung), ekstrakurikuler sekolah.
Tugasmu adalah menganalisis riwayat materi modul belajar berikut dan memberikan 2-3 saran materi pembelajaran berikutnya yang relevan, berjenjang, dan bermanfaat untuk para anggota.

Riwayat Materi Pembelajaran:
{$riwayatTeks}

Instruksi:
1. Berikan tepat 2 sampai 3 rekomendasi materi berikutnya.
2. Format balasan WAJIB berupa JSON murni dengan format array of objects:
[
  {
    "judul": "Topik atau judul materi yang diusulkan",
    "alasan": "Alasan singkat mengapa materi ini direkomendasikan untuk dipelajari selanjutnya"
  }
]
3. DILARANG menambahkan teks pengantar, penutup, atau tanda markdown di luar format JSON tersebut.
PROMPT;

        try {
            $result = $gemini->generate($prompt, ['thinking' => false]);
            $rekomendasi = $this->parseJsonRecommendations($result['text']);

            // Catat pemakaian jatah setelah berhasil
            $jatahService->catatPemakaian($user, self::FITUR);

            return response()->json([
                'message' => 'Rekomendasi materi berhasil dibuat oleh Agen.',
                'data' => [
                    'rekomendasi' => $rekomendasi,
                    'sisa_jatah' => $jatahService->sisaJatah($user, self::FITUR),
                    'token_usage' => $result['usage'],
                ],
            ]);
        } catch (GeminiException $e) {
            return response()->json([
                'message' => 'Gagal mendapatkan rekomendasi materi dari Agen: '.$e->getMessage(),
            ], 502);
        } catch (Throwable $e) {
            return response()->json([
                'message' => 'Terjadi kesalahan sistem saat memproses rekomendasi materi.',
            ], 500);
        }
    }

    /**
     * Mem-parsing dan membersihkan respons JSON rekomendasi dari Gemini API.
     *
     * @return array<int, array{judul: string, alasan: string}>
     */
    protected function parseJsonRecommendations(string $rawText): array
    {
        $clean = trim($rawText);

        // Bersihkan pembungkus markdown ```json ... ``` jika ada
        if (preg_match('/```(?:json)?\s*(\[.*?\])\s*```/s', $clean, $matches)) {
            $clean = $matches[1];
        } elseif (preg_match('/\[.*\]/s', $clean, $matches)) {
            $clean = $matches[0];
        }

        $decoded = json_decode($clean, true);

        if (! is_array($decoded)) {
            return [
                [
                    'judul' => 'Saran Umum',
                    'alasan' => $rawText,
                ],
            ];
        }

        $items = [];
        foreach ($decoded as $item) {
            if (is_array($item) && isset($item['judul'])) {
                $items[] = [
                    'judul' => (string) $item['judul'],
                    'alasan' => (string) ($item['alasan'] ?? 'Direkomendasikan untuk pengembangan kemampuan anggota.'),
                ];
            }
        }

        return ! empty($items) ? $items : [
            [
                'judul' => 'Saran Umum',
                'alasan' => $rawText,
            ],
        ];
    }
}
