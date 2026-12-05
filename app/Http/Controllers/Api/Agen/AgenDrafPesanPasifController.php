<?php

namespace App\Http\Controllers\Api\Agen;

use App\Exceptions\GeminiException;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\AnalisisKeaktifanService;
use App\Services\GeminiService;
use App\Services\JatahAgenService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class AgenDrafPesanPasifController extends Controller
{
    private const FITUR = 'draf_pesan';

    /**
     * POST /api/agen/draf-pesan-pasif
     * Membuat draf pesan ramah dan personal untuk mengajak anggota pasif kembali aktif di FKTP.
     * Akses: Mentor, Pengurus, Admin.
     */
    public function store(
        Request $request,
        GeminiService $gemini,
        JatahAgenService $jatahService,
        AnalisisKeaktifanService $analisisService
    ): JsonResponse {
        $user = $request->user();

        // 1. Cek wewenang role: mentor, pengurus, admin
        $role = is_string($user->role) ? $user->role : $user->role->value;
        if (! in_array($role, ['admin', 'mentor', 'pengurus'], true)) {
            return response()->json([
                'message' => 'Anda tidak memiliki hak akses untuk menggunakan fitur ini.',
            ], 403);
        }

        // 2. Validasi input
        $validated = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'catatan_tambahan' => ['nullable', 'string', 'max:500'],
        ], [
            'user_id.required' => 'ID pengguna anggota wajib diisi.',
            'user_id.exists' => 'Pengguna tidak ditemukan dalam sistem.',
        ]);

        /** @var User $targetUser */
        $targetUser = User::with('anggotaProfile')->findOrFail($validated['user_id']);

        // 3. Analisis keaktifan anggota target
        $keaktifan = $analisisService->hitungKeaktifanAnggota($targetUser);
        $statusKeaktifan = $keaktifan['status_keaktifan'];

        // Validasi: hanya untuk anggota pasif atau berisiko pasif
        if ($statusKeaktifan === 'aktif') {
            return response()->json([
                'message' => "Anggota {$targetUser->name} berstatus aktif ({$keaktifan['kehadiran']['persentase']}% kehadiran). Draf pesan ajakan hanya diperuntukkan bagi anggota yang berstatus pasif atau berisiko pasif.",
                'status_keaktifan' => $statusKeaktifan,
                'kehadiran' => $keaktifan['kehadiran'],
            ], 422);
        }

        // 4. Cek jatah harian SEBELUM memanggil GeminiService
        if (! $jatahService->bolehPakai($user, self::FITUR)) {
            return response()->json([
                'message' => 'Batas pemakaian harian untuk fitur "Draf Pesan Anggota Pasif" telah tercapai. Jatah akan direset besok.',
                'jenis_fitur' => self::FITUR,
                'sisa_jatah' => 0,
            ], 429);
        }

        // 5. Susun prompt untuk Gemini
        $namaTarget = $targetUser->name;
        $kelas = $targetUser->anggotaProfile?->kelas ?? '-';
        $jurusan = $targetUser->anggotaProfile?->jurusan ?? '-';
        $totalKegiatan = $keaktifan['kehadiran']['total'];
        $hadir = $keaktifan['kehadiran']['hadir'];
        $alpa = $keaktifan['kehadiran']['alpa'];
        $persentase = $keaktifan['kehadiran']['persentase'];
        $labelStatus = $statusKeaktifan === 'pasif' ? 'Pasif (sangat jarang hadir)' : 'Berisiko Pasif (mulai sering absen)';
        $catatan = ! empty($validated['catatan_tambahan']) ? trim($validated['catatan_tambahan']) : 'Tidak ada catatan tambahan.';

        $prompt = <<<PROMPT
Kamu adalah asisten kepengurusan ekstrakurikuler sekolah FKTP (Forum Kancah Teknologi Pembangunan Bandung).
Tugasmu adalah menyusun draf pesan chat WhatsApp/personal yang ramah, santun, hangat, dan bersahabat untuk menyapa seorang anggota yang jarang hadir atau mulai pasif.

Profil & Data Kehadiran Anggota:
- Nama: {$namaTarget}
- Kelas / Jurusan: {$kelas} / {$jurusan}
- Status Keaktifan: {$labelStatus}
- Rekam Kehadiran: Hadir {$hadir} dari {$totalKegiatan} kegiatan terakhir ({$persentase}%), Tidak Hadir/Alpa: {$alpa} kali.
- Catatan Tambahan dari Pengurus: {$catatan}

Pedoman Penulisan Pesan:
1. Nada bicara: hangat, suportif, penuh empati antar sesama siswa, dan JANGAN menghakimi, menyalahkan, atau membuat penerima merasa bersalah.
2. Tanyakan kabar secara tulus dan sampaikan bahwa rekan-rekan serta pembina di FKTP merindukan kehadirannya.
3. Tanyakan dengan lembut apakah ada kendala, kesibukan sekolah, atau hal yang bisa dibantu oleh tim FKTP.
4. Ajak dengan santai untuk bisa bergabung kembali di kegiatan kumpul FKTP berikutnya.
5. Gunakan bahasa Indonesia yang santun tapi akrab untuk sesama siswa/organisasi sekolah.
6. Kembalikan HANYA teks draf pesan (boleh gunakan salam pembuka dan emoji wajar secukupnya), tanpa tambahan kata pengantar atau penutup dari AI.
PROMPT;

        try {
            // Panggil GeminiService
            $result = $gemini->generate($prompt, ['thinking' => false]);

            // Catat pemakaian jatah SETELAH sukses
            $jatahService->catatPemakaian($user, self::FITUR);

            return response()->json([
                'message' => 'Draf pesan ajakan berhasil dibuat oleh Agen.',
                'data' => [
                    'target_user' => [
                        'id' => $targetUser->id,
                        'name' => $targetUser->name,
                        'kelas' => $kelas,
                        'jurusan' => $jurusan,
                    ],
                    'status_keaktifan' => $statusKeaktifan,
                    'kehadiran' => $keaktifan['kehadiran'],
                    'draf_pesan' => $result['text'],
                    'sisa_jatah' => $jatahService->sisaJatah($user, self::FITUR),
                    'token_usage' => $result['usage'],
                ],
            ]);
        } catch (GeminiException $e) {
            return response()->json([
                'message' => 'Gagal membuat draf pesan dengan Agen: '.$e->getMessage(),
            ], 502);
        } catch (Throwable $e) {
            return response()->json([
                'message' => 'Terjadi kesalahan sistem saat menyusun draf pesan.',
            ], 500);
        }
    }
}
