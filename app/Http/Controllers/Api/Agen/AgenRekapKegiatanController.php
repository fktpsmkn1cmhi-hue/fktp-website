<?php

namespace App\Http\Controllers\Api\Agen;

use App\Exceptions\GeminiException;
use App\Http\Controllers\Controller;
use App\Models\Kegiatan;
use App\Services\GeminiService;
use App\Services\JatahAgenService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class AgenRekapKegiatanController extends Controller
{
    private const FITUR = 'rekap_kegiatan';

    /**
     * GET /api/agen/rekap-kegiatan/{kegiatan}
     * Membuat draf narasi rekap kegiatan berdasarkan statistik absensi kehadiran.
     * Akses: Mentor, Pengurus, Admin.
     */
    public function show(Request $request, Kegiatan $kegiatan, GeminiService $gemini, JatahAgenService $jatahService): JsonResponse
    {
        $user = $request->user();

        // 1. Otorisasi role: mentor, pengurus, admin
        $role = is_string($user->role) ? $user->role : $user->role->value;
        if (! in_array($role, ['admin', 'mentor', 'pengurus'], true)) {
            return response()->json([
                'message' => 'Anda tidak memiliki hak akses untuk fitur rekap kegiatan.',
            ], 403);
        }

        // 2. Cek jatah harian SEBELUM memanggil GeminiService
        if (! $jatahService->bolehPakai($user, self::FITUR)) {
            return response()->json([
                'message' => 'Batas pemakaian harian untuk fitur "Rekap Kegiatan" telah tercapai. Jatah akan direset besok.',
                'jenis_fitur' => self::FITUR,
                'sisa_jatah' => 0,
            ], 429);
        }

        // 3. Ambil statistik kehadiran dari tabel absensi_kegiatan
        $hadir = $kegiatan->absensi()->where('status', 'hadir')->count();
        $izin = $kegiatan->absensi()->where('status', 'izin')->count();
        $sakit = $kegiatan->absensi()->where('status', 'sakit')->count();
        $alpa = $kegiatan->absensi()->where('status', 'alpa')->count();
        $totalTerdata = $hadir + $izin + $sakit + $alpa;

        $tanggalStr = $kegiatan->tanggal_mulai ? $kegiatan->tanggal_mulai->format('d/m/Y') : 'Tanggal belum ditentukan';
        $lokasiStr = $kegiatan->lokasi ?: 'Lokasi belum ditentukan';
        $tujuanStr = $kegiatan->tujuan ?: 'Tidak ada catatan tujuan spesifik';

        $prompt = <<<PROMPT
Kamu adalah asisten organisasi FKTP (Forum Kancah Teknologi Pembangunan Bandung), ekstrakurikuler sekolah.
Tugasmu adalah menyusun draf narasi laporan rekap pelaksanaan kegiatan berdasarkan data ringkasan absensi dan informasi kegiatan berikut:

Informasi Kegiatan:
- Nama Kegiatan: {$kegiatan->nama_kegiatan}
- Tanggal: {$tanggalStr}
- Lokasi: {$lokasiStr}
- Tujuan: {$tujuanStr}

Statistik Kehadiran Peserta:
- Total Peserta Terdata: {$totalTerdata} orang
- Hadir: {$hadir} orang
- Izin: {$izin} orang
- Sakit: {$sakit} orang
- Alpa / Tanpa Keterangan: {$alpa} orang

Instruksi:
1. Rangkai menjadi draf laporan rekap kegiatan yang profesional dan terstruktur (2-4 paragraf) dalam bahasa Indonesia.
2. Muat ringkasan pelaksanaan, analisis tingkat partisipasi/kehadiran peserta, kendala kehadiran (jika ada yang izin/sakit/alpa), serta rekomendasi tindak lanjut untuk kegiatan berikutnya.
3. DILARANG mengarang data atau menyebutkan nama individu. Fokus pada angka agregat dan fakta kegiatan yang diberikan.
4. Kembalikan HANYA teks draf narasi rekap, tanpa basa-basi pembuka atau penutup.
PROMPT;

        try {
            $result = $gemini->generate($prompt, ['thinking' => false]);

            // Catat pemakaian jatah SETELAH respons sukses
            $jatahService->catatPemakaian($user, self::FITUR);

            return response()->json([
                'message' => 'Draf rekap kegiatan berhasil dibuat oleh Agen.',
                'data' => [
                    'kegiatan_id' => $kegiatan->id,
                    'nama_kegiatan' => $kegiatan->nama_kegiatan,
                    'statistik_kehadiran' => [
                        'total_terdata' => $totalTerdata,
                        'hadir' => $hadir,
                        'izin' => $izin,
                        'sakit' => $sakit,
                        'alpa' => $alpa,
                    ],
                    'draf_rekap' => $result['text'],
                    'sisa_jatah' => $jatahService->sisaJatah($user, self::FITUR),
                    'token_usage' => $result['usage'],
                ],
            ]);
        } catch (GeminiException $e) {
            return response()->json([
                'message' => 'Gagal membuat rekap kegiatan dengan Agen: '.$e->getMessage(),
            ], 502);
        } catch (Throwable $e) {
            return response()->json([
                'message' => 'Terjadi kesalahan sistem saat memproses rekap kegiatan.',
            ], 500);
        }
    }
}
