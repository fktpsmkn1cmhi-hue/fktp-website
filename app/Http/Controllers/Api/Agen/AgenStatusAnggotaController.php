<?php

namespace App\Http\Controllers\Api\Agen;

use App\Exceptions\GeminiException;
use App\Http\Controllers\Controller;
use App\Services\AnalisisKeaktifanService;
use App\Services\GeminiService;
use App\Services\JatahAgenService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class AgenStatusAnggotaController extends Controller
{
    private const FITUR = 'status_anggota';

    /**
     * GET /api/agen/status-anggota
     * Menganalisis tingkat kehadiran anggota dari beberapa kegiatan terakhir.
     * Akses: KHUSUS Mentor, Pengurus, dan Admin (Anggota WAJIB ditolak 403).
     */
    public function index(
        Request $request,
        AnalisisKeaktifanService $analisisService,
        GeminiService $gemini,
        JatahAgenService $jatahService
    ): JsonResponse {
        $user = $request->user();

        // 1. Otorisasi ketat: HANYA mentor, pengurus, dan admin.
        // Role anggota WAJIB ditolak 403 meskipun memiliki token valid.
        $role = is_string($user->role) ? $user->role : $user->role->value;
        if (! in_array($role, ['admin', 'mentor', 'pengurus'], true) || $role === 'anggota') {
            return response()->json([
                'message' => 'Anda tidak memiliki hak akses untuk melihat data analisis status anggota.',
            ], 403);
        }

        // 2. Cek jatah harian SEBELUM memanggil GeminiService
        if (! $jatahService->bolehPakai($user, self::FITUR)) {
            return response()->json([
                'message' => 'Batas pemakaian harian untuk fitur "Analisis Status Anggota" telah tercapai. Jatah akan direset besok.',
                'jenis_fitur' => self::FITUR,
                'sisa_jatah' => 0,
            ], 429);
        }

        // 3. Hitung status keaktifan dengan aturan eksplisit di kode PHP
        $hasilAnalisis = $analisisService->analisisSeluruhAnggota();
        $ringkasan = $hasilAnalisis['ringkasan'];
        $kegiatanCount = $hasilAnalisis['kegiatan_count'];
        $daftarAnggota = $hasilAnalisis['daftar'];

        // Susun prompt ringkasan ke Gemini untuk merangkai narasi evaluasi & saran tindak lanjut
        $totalAnggota = $ringkasan['total'];
        $aktifCount = $ringkasan['aktif'];
        $berisikoCount = $ringkasan['berisiko_pasif'];
        $pasifCount = $ringkasan['pasif'];

        $prompt = <<<PROMPT
Kamu adalah asisten organisasi FKTP (Forum Kancah Teknologi Pembangunan Bandung), ekstrakurikuler sekolah.
Sistem internal PHP telah selesai menghitung tingkat kehadiran anggota aktif berdasarkan {$kegiatanCount} kegiatan kumpul rutin terakhir dengan aturan baku:
- Aktif: Kehadiran >= 60%
- Berisiko Pasif: Kehadiran 40% - 59% (alpa 2 kali)
- Pasif: Kehadiran < 40% (alpa >= 3 kali)

Data Ringkasan Hasil Perhitungan:
- Total Anggota Terdaftar: {$totalAnggota} orang
- Anggota Berstatus Aktif: {$aktifCount} orang
- Anggota Berisiko Pasif: {$berisikoCount} orang
- Anggota Pasif: {$pasifCount} orang

Tugasmu:
1. Rangkai ringkasan eksekutif singkat (2-3 paragraf) dalam bahasa Indonesia mengenai kondisi partisipasi anggota secara umum.
2. Berikan saran/rekomendasi langkah pendekatan yang bersahabat, suportif, dan edukatif bagi pengurus dan mentor untuk merangkul kembali anggota yang mulai jarang hadir tanpa kesan menghakimi.
3. DILARANG menentukan atau mengubah status keaktifan karena sudah dihitung oleh sistem.
4. Kembalikan HANYA teks narasi evaluasi, tanpa prolog atau penutup berlebihan.
PROMPT;

        try {
            $result = $gemini->generate($prompt, ['thinking' => false]);

            // Catat pemakaian jatah SETELAH berhasil
            $jatahService->catatPemakaian($user, self::FITUR);

            return response()->json([
                'message' => 'Analisis status anggota berhasil diproses.',
                'data' => [
                    'total_anggota_dianalisis' => $totalAnggota,
                    'kegiatan_dianalisis_count' => $kegiatanCount,
                    'ringkasan_status' => [
                        'aktif' => $aktifCount,
                        'berisiko_pasif' => $berisikoCount,
                        'pasif' => $pasifCount,
                    ],
                    'ambang_batas' => [
                        'basis_kegiatan' => AnalisisKeaktifanService::JUMLAH_KEGIATAN_ANALISIS,
                        'kriteria_aktif' => 'Kehadiran >= 60%',
                        'kriteria_berisiko' => 'Kehadiran 40% - 59% (alpa 2 kali)',
                        'kriteria_pasif' => 'Kehadiran < 40% atau alpa >= 3 kali',
                    ],
                    'daftar_anggota' => $daftarAnggota,
                    'narasi_evaluasi' => $result['text'],
                    'sisa_jatah' => $jatahService->sisaJatah($user, self::FITUR),
                    'token_usage' => $result['usage'],
                ],
            ]);
        } catch (GeminiException $e) {
            return response()->json([
                'message' => 'Gagal memproses narasi evaluasi anggota dari Agen: '.$e->getMessage(),
            ], 502);
        } catch (Throwable $e) {
            return response()->json([
                'message' => 'Terjadi kesalahan sistem saat menganalisis status anggota.',
            ], 500);
        }
    }
}
