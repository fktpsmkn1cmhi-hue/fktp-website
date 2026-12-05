<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Models\AgenPercakapan;
use App\Models\JatahPemakaianAgen;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AgenChatTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $mentor;

    private User $pengurus;

    private User $anggota;

    private User $userUmum;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create(['role' => Role::Admin, 'name' => 'Admin FKTP']);
        $this->mentor = User::factory()->create(['role' => Role::Mentor, 'name' => 'Pembina Budi']);
        $this->pengurus = User::factory()->create(['role' => Role::Pengurus, 'name' => 'Ketua Sarah']);
        $this->anggota = User::factory()->create(['role' => Role::Anggota, 'name' => 'Anggota Rian']);
        $this->userUmum = User::factory()->create(['role' => Role::User, 'name' => 'User Umum']);
    }

    public function test_tamu_belum_terautentikasi_ditolak_401(): void
    {
        $this->postJson('/api/agen/chat', ['pesan' => 'Halo'])
            ->assertUnauthorized();

        $this->getJson('/api/agen/chat/riwayat')
            ->assertUnauthorized();

        $this->deleteJson('/api/agen/chat/riwayat')
            ->assertUnauthorized();
    }

    public function test_role_user_umum_ditolak_403(): void
    {
        $this->actingAs($this->userUmum, 'sanctum')
            ->postJson('/api/agen/chat', ['pesan' => 'Halo'])
            ->assertForbidden();

        $this->actingAs($this->userUmum, 'sanctum')
            ->getJson('/api/agen/chat/riwayat')
            ->assertForbidden();
    }

    public function test_validasi_pesan_tidak_boleh_kosong(): void
    {
        $this->actingAs($this->anggota, 'sanctum')
            ->postJson('/api/agen/chat', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['pesan']);
    }

    public function test_instruksi_sistem_terpersonalisasi_sesuai_peran_user(): void
    {
        Http::fake([
            'https://generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    [
                        'content' => [
                            'parts' => [
                                ['text' => 'Halo! Ada yang bisa saya bantu terkait pembinaan siswa hari ini?'],
                            ],
                        ],
                    ],
                ],
                'usageMetadata' => ['totalTokenCount' => 60],
            ], 200),
        ]);

        // 1. Mentor mengakses chat
        $this->actingAs($this->mentor, 'sanctum')
            ->postJson('/api/agen/chat', [
                'pesan' => 'Bagaimana saran evaluasi kumpul pekan ini?',
            ])
            ->assertOk();

        Http::assertSent(function ($request) {
            $data = $request->data();
            $systemInstruction = $data['systemInstruction']['parts'][0]['text'] ?? '';

            return str_contains($systemInstruction, 'pembina/mentor')
                && str_contains($systemInstruction, 'evaluasi kegiatan');
        });

        // 2. Anggota mengakses chat
        Http::fake([
            'https://generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    [
                        'content' => [
                            'parts' => [
                                ['text' => 'Hai! Mari kita pelajari materi tersebut bersama.'],
                            ],
                        ],
                    ],
                ],
                'usageMetadata' => ['totalTokenCount' => 50],
            ], 200),
        ]);

        $this->actingAs($this->anggota, 'sanctum')
            ->postJson('/api/agen/chat', [
                'pesan' => 'Bantu saya memahami tips belajar efektif.',
            ])
            ->assertOk();

        Http::assertSent(function ($request) {
            $data = $request->data();
            $systemInstruction = $data['systemInstruction']['parts'][0]['text'] ?? '';

            return str_contains($systemInstruction, 'asisten belajar')
                && str_contains($systemInstruction, 'tips belajar praktis');
        });
    }

    public function test_multi_turn_riwayat_percakapan_terkirim_ke_gemini(): void
    {
        // Masukkan riwayat pesan lama
        AgenPercakapan::create([
            'user_id' => $this->pengurus->id,
            'peran_pengirim' => 'user',
            'pesan' => 'Siapa ketua divisi humas?',
            'created_at' => Carbon::now()->subMinutes(5),
        ]);
        AgenPercakapan::create([
            'user_id' => $this->pengurus->id,
            'peran_pengirim' => 'agen',
            'pesan' => 'Ketua divisi humas adalah Farhan.',
            'created_at' => Carbon::now()->subMinutes(4),
        ]);

        Http::fake([
            'https://generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    [
                        'content' => [
                            'parts' => [
                                ['text' => 'Program kerja divisi humas mencakup publikasi dokumentasi dan kerja sama sponsorship.'],
                            ],
                        ],
                    ],
                ],
                'usageMetadata' => ['totalTokenCount' => 120],
            ], 200),
        ]);

        $response = $this->actingAs($this->pengurus, 'sanctum')
            ->postJson('/api/agen/chat', [
                'pesan' => 'Lalu apa saja program kerjanya?',
            ]);

        $response->assertOk()
            ->assertJsonStructure([
                'message',
                'data' => [
                    'jawaban',
                    'created_at',
                    'sisa_jatah',
                    'token_usage',
                ],
            ]);

        // Verifikasi bahwa contents yang dikirim ke Gemini mencakup riwayat sebelumnya (multi-turn)
        Http::assertSent(function ($request) {
            $contents = $request->data()['contents'] ?? [];

            if (count($contents) < 3) {
                return false;
            }

            // Pesan 1 (user lama)
            $turn1 = $contents[0]['parts'][0]['text'] ?? '';
            // Pesan 2 (model/agen lama)
            $turn2 = $contents[1]['parts'][0]['text'] ?? '';
            // Pesan 3 (user baru)
            $turn3 = $contents[2]['parts'][0]['text'] ?? '';

            return str_contains($turn1, 'Siapa ketua divisi humas')
                && str_contains($turn2, 'Farhan')
                && str_contains($turn3, 'program kerjanya');
        });

        // Verifikasi kedua pesan tersimpan ke database
        $this->assertDatabaseHas('agen_percakapan', [
            'user_id' => $this->pengurus->id,
            'peran_pengirim' => 'user',
            'pesan' => 'Lalu apa saja program kerjanya?',
        ]);

        $this->assertDatabaseHas('agen_percakapan', [
            'user_id' => $this->pengurus->id,
            'peran_pengirim' => 'agen',
            'pesan' => 'Program kerja divisi humas mencakup publikasi dokumentasi dan kerja sama sponsorship.',
        ]);

        // Verifikasi jatah pemakaian kuota chat tercatat
        $todayStr = Carbon::now('Asia/Jakarta')->toDateString();
        $terpakai = JatahPemakaianAgen::where('user_id', $this->pengurus->id)
            ->where('jenis_fitur', 'chat')
            ->whereDate('tanggal', $todayStr)
            ->value('jumlah_pemakaian');

        expect($terpakai)->toBe(1);
    }

    public function test_mengambil_dan_membersihkan_riwayat_chat(): void
    {
        AgenPercakapan::create([
            'user_id' => $this->anggota->id,
            'peran_pengirim' => 'user',
            'pesan' => 'Tes pesan 1',
        ]);
        AgenPercakapan::create([
            'user_id' => $this->anggota->id,
            'peran_pengirim' => 'agen',
            'pesan' => 'Jawaban tes 1',
        ]);

        // 1. Ambil riwayat
        $getRes = $this->actingAs($this->anggota, 'sanctum')
            ->getJson('/api/agen/chat/riwayat');

        $getRes->assertOk()
            ->assertJsonCount(2, 'data.riwayat');

        expect($getRes->json('data.riwayat.0.pesan'))->toBe('Tes pesan 1')
            ->and($getRes->json('data.riwayat.1.pesan'))->toBe('Jawaban tes 1');

        // 2. Bersihkan riwayat
        $delRes = $this->actingAs($this->anggota, 'sanctum')
            ->deleteJson('/api/agen/chat/riwayat');

        $delRes->assertOk();

        $this->assertDatabaseMissing('agen_percakapan', [
            'user_id' => $this->anggota->id,
        ]);
    }

    public function test_chat_ditolak_429_jika_jatah_habis_tanpa_memanggil_gemini(): void
    {
        Http::fake();

        $fitur = 'chat';
        $limit = config("agen.limits.{$fitur}", 15);
        $today = Carbon::now('Asia/Jakarta')->toDateString();

        JatahPemakaianAgen::create([
            'user_id' => $this->anggota->id,
            'jenis_fitur' => $fitur,
            'tanggal' => $today,
            'jumlah_pemakaian' => $limit,
        ]);

        $response = $this->actingAs($this->anggota, 'sanctum')
            ->postJson('/api/agen/chat', [
                'pesan' => 'Pertanyaan saat kuota habis',
            ]);

        $response->assertStatus(429)
            ->assertJson([
                'message' => 'Batas pemakaian harian untuk fitur "Tanya Agen (Chat)" telah tercapai. Jatah akan direset besok.',
                'jenis_fitur' => $fitur,
                'sisa_jatah' => 0,
            ]);

        Http::assertNothingSent();
    }

    public function test_halaman_dashboard_tanya_agen_dapat_dibuka_via_web(): void
    {
        $response = $this->actingAs($this->anggota)
            ->get('/dashboard/tanya-agen');

        $response->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard/TanyaAgen/Index')
                ->has('initialRiwayat')
                ->has('sisaJatah')
                ->has('userRole')
                ->has('userName')
            );
    }
}
