<?php

namespace App\Http\Controllers\Api\Agen;

use App\Exceptions\GeminiException;
use App\Http\Controllers\Controller;
use App\Services\GeminiService;
use App\Services\JatahAgenService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class AgenDeskripsiKegiatanController extends Controller
{
    private const FITUR = 'deskripsi_kegiatan';

    /**
     * POST /api/agen/deskripsi-kegiatan
     * Bantuan AI untuk menyusun draf narasi deskripsi kegiatan dari poin-poin ide singkat.
     * Akses: Mentor, Pengurus, Admin.
     */
    public function store(Request $request, GeminiService $gemini, JatahAgenService $jatahService): JsonResponse
    {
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
            'nama_kegiatan' => ['required', 'string', 'max:255'],
            'tujuan' => ['nullable', 'string', 'max:1000'],
            'poin_kegiatan' => ['required'], // bisa string atau array
        ], [
            'nama_kegiatan.required' => 'Nama kegiatan wajib diisi.',
            'poin_kegiatan.required' => 'Poin-poin kegiatan wajib diisi.',
        ]);

        // 3. Cek jatah harian SEBELUM memanggil GeminiService
        if (! $jatahService->bolehPakai($user, self::FITUR)) {
            return response()->json([
                'message' => 'Batas pemakaian harian untuk fitur "Bantu Deskripsi Kegiatan" telah tercapai. Jatah akan direset besok.',
                'jenis_fitur' => self::FITUR,
                'sisa_jatah' => 0,
            ], 429);
        }

        // Format poin kegiatan menjadi teks terstruktur
        $poinRaw = $validated['poin_kegiatan'];
        if (is_array($poinRaw)) {
            $poinTeks = implode("\n- ", array_map('trim', array_filter($poinRaw)));
            $poinTeks = '- '.$poinTeks;
        } else {
            $poinTeks = trim($poinRaw);
        }

        $namaKegiatan = trim($validated['nama_kegiatan']);
        $tujuan = ! empty($validated['tujuan']) ? trim($validated['tujuan']) : 'Tidak ada catatan tujuan spesifik';

        $prompt = <<<PROMPT
Kamu adalah asisten organisasi FKTP (Forum Kancah Teknologi Pembangunan Bandung), ekstrakurikuler sekolah.
Tugasmu adalah merangkai poin-poin ide kegiatan menjadi narasi draf deskripsi kegiatan yang rapi, menarik, inspiratif, dan mudah dipahami oleh siswa.

Informasi Kegiatan:
- Nama Kegiatan: {$namaKegiatan}
- Tujuan: {$tujuan}
- Poin-poin / Rundown Singkat:
{$poinTeks}

Instruksi:
1. Buat draf deskripsi kegiatan yang lengkap (1-3 paragraf) dalam bahasa Indonesia yang baku namun ramah siswa.
2. Jelaskan latar belakang/urgensi, tujuan utama, dan gambaran manfaat yang akan didapatkan peserta.
3. Jangan menambahkan tanggal/lokasi palsu di luar data yang diberikan.
4. Kembalikan HANYA teks draf deskripsi, tanpa prolog atau basa-basi pembuka/penutup.
PROMPT;

        try {
            // Panggil GeminiService
            $result = $gemini->generate($prompt, ['thinking' => false]);

            // Catat pemakaian jatah SETELAH respons sukses
            $jatahService->catatPemakaian($user, self::FITUR);

            return response()->json([
                'message' => 'Draf deskripsi kegiatan berhasil dibuat oleh Agen.',
                'data' => [
                    'nama_kegiatan' => $namaKegiatan,
                    'draf_deskripsi' => $result['text'],
                    'sisa_jatah' => $jatahService->sisaJatah($user, self::FITUR),
                    'token_usage' => $result['usage'],
                ],
            ]);
        } catch (GeminiException $e) {
            return response()->json([
                'message' => 'Gagal memproses draf kegiatan dengan Agen: '.$e->getMessage(),
            ], 502);
        } catch (Throwable $e) {
            return response()->json([
                'message' => 'Terjadi kesalahan sistem saat memproses draf kegiatan.',
            ], 500);
        }
    }
}
