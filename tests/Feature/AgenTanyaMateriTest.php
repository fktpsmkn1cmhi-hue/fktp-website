<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Models\JatahPemakaianAgen;
use App\Models\MateriKegiatan;
use App\Models\MateriTeks;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AgenTanyaMateriTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $mentor;

    private User $pengurus;

    private User $anggota;

    private User $userUmum;

    private MateriKegiatan $materiSelesai;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create(['role' => Role::Admin]);
        $this->mentor = User::factory()->create(['role' => Role::Mentor]);
        $this->pengurus = User::factory()->create(['role' => Role::Pengurus]);
        $this->anggota = User::factory()->create(['role' => Role::Anggota]);
        $this->userUmum = User::factory()->create(['role' => Role::User]);

        // Buat materi yang status ekstraksinya selesai
        $this->materiSelesai = MateriKegiatan::create([
            'uploader_id' => $this->admin->id,
            'judul' => 'Dasar Kepemimpinan dan Manajemen Organisasi',
            'slug' => 'dasar-kepemimpinan-dan-manajemen-organisasi',
            'kategori' => 'Kepemimpinan',
            'deskripsi' => 'Modul panduan kepemimpinan untuk siswa FKTP.',
            'status' => 'publik',
            'status_ekstraksi' => 'selesai',
        ]);

        // Isi 2 segmen materi teks
        MateriTeks::create([
            'materi_id' => $this->materiSelesai->id,
            'urutan' => 1,
            'isi' => "Bab 1: Definisi Kepemimpinan.\nKepemimpinan di FKTP berorientasi pada keteladanan, komunikasi empatik, dan kerja sama tim. Seorang pemimpin harus mendengarkan aspirasi rekan-rekannya.",
            'jumlah_karakter' => 150,
        ]);

        MateriTeks::create([
            'materi_id' => $this->materiSelesai->id,
            'urutan' => 2,
            'isi' => "Bab 2: Manajemen Waktu Siswa.\nTeknik Pomodoro disarankan untuk membagi waktu antara kegiatan ekstrakurikuler dan tugas akademik, yaitu 25 menit fokus dan 5 menit istirahat.",
            'jumlah_karakter' => 160,
        ]);
    }

    public function test_tamu_belum_terautentikasi_ditolak_401(): void
    {
        $this->postJson('/api/agen/tanya-materi', [
            'materi_id' => $this->materiSelesai->id,
            'pertanyaan' => 'Apa itu teknik Pomodoro?',
        ])->assertUnauthorized();
    }

    public function test_role_selain_anggota_mentor_pengurus_admin_ditolak_403(): void
    {
        $this->actingAs($this->userUmum, 'sanctum')
            ->postJson('/api/agen/tanya-materi', [
                'materi_id' => $this->materiSelesai->id,
                'pertanyaan' => 'Apa itu teknik Pomodoro?',
            ])->assertForbidden();
    }

    public function test_validasi_input_materi_id_dan_pertanyaan(): void
    {
        $this->actingAs($this->anggota, 'sanctum')
            ->postJson('/api/agen/tanya-materi', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['materi_id', 'pertanyaan']);

        // Pertanyaan kurang dari 3 karakter
        $this->actingAs($this->anggota, 'sanctum')
            ->postJson('/api/agen/tanya-materi', [
                'materi_id' => $this->materiSelesai->id,
                'pertanyaan' => 'a',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['pertanyaan']);
    }

    public function test_materi_dengan_status_ekstraksi_belum_selesai_ditolak_422(): void
    {
        $materiProses = MateriKegiatan::create([
            'uploader_id' => $this->admin->id,
            'judul' => 'Materi Sedang Diekstrak',
            'slug' => 'materi-sedang-diekstrak',
            'status' => 'publik',
            'status_ekstraksi' => 'proses',
        ]);

        $response = $this->actingAs($this->anggota, 'sanctum')
            ->postJson('/api/agen/tanya-materi', [
                'materi_id' => $materiProses->id,
                'pertanyaan' => 'Apa ringkasan materi ini?',
            ]);

        $response->assertStatus(422)
            ->assertJson([
                'status_ekstraksi' => 'proses',
            ]);

        expect($response->json('message'))->toContain('belum siap untuk tanya jawab');
    }

    public function test_materi_yang_belum_memiliki_teks_ekstraksi_ditolak_422(): void
    {
        $materiKosong = MateriKegiatan::create([
            'uploader_id' => $this->admin->id,
            'judul' => 'Materi Kosong',
            'slug' => 'materi-kosong',
            'status' => 'publik',
            'status_ekstraksi' => 'selesai',
        ]);

        $response = $this->actingAs($this->anggota, 'sanctum')
            ->postJson('/api/agen/tanya-materi', [
                'materi_id' => $materiKosong->id,
                'pertanyaan' => 'Apa isi materi ini?',
            ]);

        $response->assertStatus(422);
        expect($response->json('message'))->toContain('belum memiliki teks');
    }

    public function test_berhasil_menjawab_pertanyaan_berdasarkan_materi(): void
    {
        Http::fake([
            'https://generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    [
                        'content' => [
                            'parts' => [
                                [
                                    'text' => 'Berdasarkan Bab 2 materi, teknik Pomodoro adalah metode membagi waktu dengan 25 menit fokus belajar/kegiatan dan 5 menit istirahat.',
                                ],
                            ],
                        ],
                    ],
                ],
                'usageMetadata' => [
                    'promptTokenCount' => 150,
                    'candidatesTokenCount' => 45,
                    'totalTokenCount' => 195,
                ],
            ], 200),
        ]);

        $response = $this->actingAs($this->anggota, 'sanctum')
            ->postJson('/api/agen/tanya-materi', [
                'materi_id' => $this->materiSelesai->id,
                'pertanyaan' => 'Bagaimana cara kerja teknik Pomodoro menurut modul ini?',
            ]);

        $response->assertOk()
            ->assertJsonStructure([
                'message',
                'data' => [
                    'materi_id',
                    'judul_materi',
                    'pertanyaan',
                    'jawaban',
                    'sisa_jatah',
                    'token_usage',
                ],
            ]);

        expect($response->json('data.judul_materi'))->toBe('Dasar Kepemimpinan dan Manajemen Organisasi')
            ->and($response->json('data.jawaban'))->toContain('teknik Pomodoro');

        // Pastikan prompt ke Gemini menyertakan teks materi dan pertanyaan
        Http::assertSent(function ($request) {
            $text = $request->data()['contents'][0]['parts'][0]['text'];

            return str_contains($text, 'Bab 1: Definisi Kepemimpinan')
                && str_contains($text, 'Teknik Pomodoro disarankan')
                && str_contains($text, 'Bagaimana cara kerja teknik Pomodoro');
        });

        // Verifikasi kuota terpakai
        $todayStr = Carbon::now('Asia/Jakarta')->toDateString();
        $terpakai = JatahPemakaianAgen::where('user_id', $this->anggota->id)
            ->where('jenis_fitur', 'tanya_jawab_materi')
            ->whereDate('tanggal', $todayStr)
            ->value('jumlah_pemakaian');

        expect($terpakai)->toBe(1);
    }

    public function test_tanya_materi_ditolak_429_jika_jatah_habis_tanpa_memanggil_gemini(): void
    {
        Http::fake();

        $fitur = 'tanya_jawab_materi';
        $limit = config("agen.limits.{$fitur}", 15);
        $today = Carbon::now('Asia/Jakarta')->toDateString();

        JatahPemakaianAgen::create([
            'user_id' => $this->anggota->id,
            'jenis_fitur' => $fitur,
            'tanggal' => $today,
            'jumlah_pemakaian' => $limit,
        ]);

        $response = $this->actingAs($this->anggota, 'sanctum')
            ->postJson('/api/agen/tanya-materi', [
                'materi_id' => $this->materiSelesai->id,
                'pertanyaan' => 'Apa itu kepemimpinan?',
            ]);

        $response->assertStatus(429)
            ->assertJson([
                'message' => 'Batas pemakaian harian untuk fitur "Tanya Jawab Materi" telah tercapai. Jatah akan direset besok.',
                'jenis_fitur' => $fitur,
                'sisa_jatah' => 0,
            ]);

        Http::assertNothingSent();
    }
}
