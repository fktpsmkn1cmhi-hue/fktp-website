<?php

namespace App\Http\Controllers\Api\Agen;

use App\Exceptions\GeminiException;
use App\Http\Controllers\Controller;
use App\Models\AgenPercakapan;
use App\Services\GeminiService;
use App\Services\JatahAgenService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class AgenChatController extends Controller
{
    private const FITUR = 'chat';

    /**
     * POST /api/agen/chat
     * Mengirim pesan ke Agen Tanya AI dengan riwayat percakapan multi-turn dan sistem prompt sesuai peran.
     */
    public function sendMessage(Request $request, GeminiService $gemini, JatahAgenService $jatahService): JsonResponse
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
            'pesan' => ['required', 'string', 'min:1', 'max:2000'],
        ], [
            'pesan.required' => 'Pesan tidak boleh kosong.',
            'pesan.max' => 'Pesan maksimal 2000 karakter.',
        ]);

        $pesanBaru = trim($validated['pesan']);

        // 3. Cek batas jatah harian SEBELUM memanggil GeminiService
        if (! $jatahService->bolehPakai($user, self::FITUR)) {
            return response()->json([
                'message' => 'Batas pemakaian harian untuk fitur "Tanya Agen (Chat)" telah tercapai. Jatah akan direset besok.',
                'jenis_fitur' => self::FITUR,
                'sisa_jatah' => 0,
            ], 429);
        }

        // 4. Ambil 10 pesan riwayat terakhir user secara kronologis
        $riwayat = AgenPercakapan::where('user_id', $user->id)
            ->latest('id')
            ->take(10)
            ->get()
            ->reverse();

        // Susun struktur multi-turn contents untuk Gemini API
        $contents = [];
        foreach ($riwayat as $item) {
            $roleGemini = $item->peran_pengirim === 'user' ? 'user' : 'model';
            $contents[] = [
                'role' => $roleGemini,
                'parts' => [
                    ['text' => $item->pesan],
                ],
            ];
        }

        // Tambahkan pesan terkini dari pengguna
        $contents[] = [
            'role' => 'user',
            'parts' => [
                ['text' => $pesanBaru],
            ],
        ];

        // 5. Susun System Instruction spesifik berdasarkan peran pengguna
        $systemInstruction = $this->buildSystemInstruction($role, $user->name);

        try {
            // Panggil GeminiService
            $result = $gemini->generate($contents, [
                'thinking' => false,
                'systemInstruction' => $systemInstruction,
            ]);

            $jawabanAgen = $result['text'];

            // Simpan riwayat percakapan ke database
            AgenPercakapan::create([
                'user_id' => $user->id,
                'peran_pengirim' => 'user',
                'pesan' => $pesanBaru,
            ]);

            $agenMsg = AgenPercakapan::create([
                'user_id' => $user->id,
                'peran_pengirim' => 'agen',
                'pesan' => $jawabanAgen,
            ]);

            // Catat pemakaian jatah SETELAH sukses
            $jatahService->catatPemakaian($user, self::FITUR);

            return response()->json([
                'message' => 'Pesan berhasil dibalas oleh Agen.',
                'data' => [
                    'jawaban' => $jawabanAgen,
                    'created_at' => $agenMsg->created_at->toISOString(),
                    'sisa_jatah' => $jatahService->sisaJatah($user, self::FITUR),
                    'token_usage' => $result['usage'],
                ],
            ]);
        } catch (GeminiException $e) {
            return response()->json([
                'message' => 'Gagal memproses percakapan dengan Agen: '.$e->getMessage(),
            ], 502);
        } catch (Throwable $e) {
            return response()->json([
                'message' => 'Terjadi kesalahan sistem saat memproses pesan chat.',
            ], 500);
        }
    }

    /**
     * GET /api/agen/chat/riwayat
     * Mengambil riwayat percakapan user yang sedang login.
     */
    public function getHistory(Request $request, JatahAgenService $jatahService): JsonResponse
    {
        $user = $request->user();

        $role = is_string($user->role) ? $user->role : $user->role->value;
        if (! in_array($role, ['admin', 'mentor', 'pengurus', 'anggota'], true)) {
            return response()->json([
                'message' => 'Anda tidak memiliki hak akses untuk fitur ini.',
            ], 403);
        }

        $riwayat = AgenPercakapan::where('user_id', $user->id)
            ->latest('id')
            ->take(50)
            ->get()
            ->reverse()
            ->values()
            ->map(function ($item) {
                return [
                    'id' => $item->id,
                    'peran_pengirim' => $item->peran_pengirim,
                    'pesan' => $item->pesan,
                    'created_at' => $item->created_at->toISOString(),
                ];
            });

        return response()->json([
            'message' => 'Riwayat chat berhasil dimuat.',
            'data' => [
                'riwayat' => $riwayat,
                'sisa_jatah' => $jatahService->sisaJatah($user, self::FITUR),
                'role' => $role,
            ],
        ]);
    }

    /**
     * DELETE /api/agen/chat/riwayat
     * Membersihkan seluruh riwayat percakapan user yang sedang login.
     */
    public function clearHistory(Request $request): JsonResponse
    {
        $user = $request->user();

        AgenPercakapan::where('user_id', $user->id)->delete();

        return response()->json([
            'message' => 'Riwayat percakapan berhasil dibersihkan.',
        ]);
    }

    /**
     * Membangun instruksi sistem AI yang terpersonalisasi sesuai peran.
     */
    private function buildSystemInstruction(string $role, string $namaUser): string
    {
        $roleGuidance = match ($role) {
            'mentor' => 'Kamu bertindak sebagai asisten pembina/mentor. Tugas utamamu adalah membantu mentor dalam mengevaluasi kegiatan yang telah berjalan, memberikan ide pembinaan anggota yang efektif dan suportif, serta merumuskan saran tindak lanjut kegiatan.',
            'pengurus' => 'Kamu bertindak sebagai asisten kepengurusan siswa. Tugas utamamu adalah membantu pengurus dalam menyusun draf administrasi, merancang ide kegiatan kreatif, koordinasi program kerja antar divisi, dan memantau keaktifan anggota organisasi.',
            'anggota' => 'Kamu bertindak sebagai asisten belajar dan rekan diskusi untuk anggota ekstrakurikuler. Tugas utamamu adalah membantu menjelaskan materi ekstrakurikuler dengan bahasa yang mudah dipahami siswa, memberikan tips belajar praktis, dan memandu persiapan menghadapi kegiatan kumpul.',
            'admin' => 'Kamu bertindak sebagai asisten manajemen utama ekstrakurikuler FKTP. Berikan dukungan menyeluruh baik pada aspek kepengurusan, pembinaan mentor, maupun kelancaran kegiatan operasional organisasi.',
            'admin' => 'Kamu bertindak sebagai asisten manajemen utama ekstrakurikuler FKTP (Forum Kancah Teknologi Pembangunan Bandung). Berikan dukungan menyeluruh baik pada aspek kepengurusan, pembinaan mentor, maupun kelancaran kegiatan operasional organisasi.',
            default => 'Kamu bertindak sebagai asisten cerdas untuk FKTP.',
        };

        return <<<INSTRUCTION
Kamu adalah asisten resmi untuk FKTP (Forum Kancah Teknologi Pembangunan Bandung), sebuah organisasi ekstrakurikuler sekolah bidang teknologi di Bandung.
Kamu adalah asisten resmi untuk FKTP (Forum Kancah Teknologi Pembangunan Bandung), sebuah organisasi ekstrakurikuler sekolah bidang teknologi dan inovasi di Bandung.
PENTING: Kepanjangan resmi FKTP adalah Forum Kancah Teknologi Pembangunan Bandung (BUKAN Forum Komunikasi Teman Pelajar, dan BUKAN Teman Belajar). Pastikan kamu selalu konsisten menggunakan identitas resmi ini.
Nama pengguna yang sedang berbicara denganmu: {$namaUser} (Peran: {$role}).

Peran dan Fokus Bantuanmu:
{$roleGuidance}

Aturan Komunikasi:
1. Bersikaplah ramah, bersahabat, penuh empati, edukatif, dan santun antarsiswa/pembina sekolah.
2. Fokuslah secara konsisten pada konteks kegiatan sekolah, organisasi ekstrakurikuler, dan materi pembelajaran FKTP.
2. Fokuslah secara konsisten pada konteks kegiatan sekolah, organisasi ekstrakurikuler teknologi, dan materi FKTP.
3. Tolak dengan sopan pertanyaan yang melenceng jauh di luar konteks sekolah, ekstrakurikuler, atau kegiatan organisasi FKTP.
4. Gunakan bahasa Indonesia yang baik, lugas, dan nyaman dibaca.
INSTRUCTION;
    }
}
