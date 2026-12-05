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

class AgenKuisMateriTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $mentor;

    private User $pengurus;

    private User $anggota;

    private User $userUmum;

    private MateriKegiatan $materi;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create(['role' => Role::Admin]);
        $this->mentor = User::factory()->create(['role' => Role::Mentor]);
        $this->pengurus = User::factory()->create(['role' => Role::Pengurus]);
        $this->anggota = User::factory()->create(['role' => Role::Anggota]);
        $this->userUmum = User::factory()->create(['role' => Role::User]);

        $this->materi = MateriKegiatan::create([
            'uploader_id' => $this->admin->id,
            'judul' => 'Teknik Public Speaking dan Presentasi Efektif',
            'slug' => 'teknik-public-speaking-dan-presentasi-efektif',
            'kategori' => 'Keterampilan',
            'deskripsi' => 'Panduan berbicara di depan umum bagi siswa.',
            'status' => 'publik',
            'status_ekstraksi' => 'selesai',
        ]);

        MateriTeks::create([
            'materi_id' => $this->materi->id,
            'urutan' => 1,
            'isi' => 'Prinsip utama public speaking adalah memahami audiens dan menguasai pesan. Kontak mata dengan audiens dilakukan minimal 3-5 detik per orang untuk membangun koneksi.',
            'jumlah_karakter' => 150,
        ]);

        MateriTeks::create([
            'materi_id' => $this->materi->id,
            'urutan' => 2,
            'isi' => 'Struktur presentasi yang baik terdiri dari 3 bagian: Pembuka (Hook), Isi (3 Poin Utama), dan Penutup (Call to Action / Pesan Kunci).',
            'jumlah_karakter' => 130,
        ]);
    }

    public function test_tamu_belum_terautentikasi_ditolak_401(): void
    {
        $this->postJson('/api/agen/kuis-materi', [
            'materi_id' => $this->materi->id,
        ])->assertUnauthorized();
    }

    public function test_role_user_umum_ditolak_403(): void
    {
        $this->actingAs($this->userUmum, 'sanctum')
            ->postJson('/api/agen/kuis-materi', [
                'materi_id' => $this->materi->id,
            ])->assertForbidden();
    }

    public function test_validasi_input_materi_id_dan_jumlah_soal(): void
    {
        $this->actingAs($this->anggota, 'sanctum')
            ->postJson('/api/agen/kuis-materi', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['materi_id']);

        // Jumlah soal di luar batas (misal: 15)
        $this->actingAs($this->anggota, 'sanctum')
            ->postJson('/api/agen/kuis-materi', [
                'materi_id' => $this->materi->id,
                'jumlah_soal' => 15,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['jumlah_soal']);
    }

    public function test_materi_dengan_status_ekstraksi_belum_selesai_ditolak_422(): void
    {
        $materiBelum = MateriKegiatan::create([
            'uploader_id' => $this->admin->id,
            'judul' => 'Materi Belum Selesai',
            'slug' => 'materi-belum-selesai',
            'status' => 'publik',
            'status_ekstraksi' => 'belum',
        ]);

        $response = $this->actingAs($this->mentor, 'sanctum')
            ->postJson('/api/agen/kuis-materi', [
                'materi_id' => $materiBelum->id,
            ]);

        $response->assertStatus(422)
            ->assertJson([
                'status_ekstraksi' => 'belum',
            ]);

        expect($response->json('message'))->toContain('belum siap dibuat kuis');
    }

    public function test_berhasil_membuat_kuis_pilihan_ganda_terstruktur(): void
    {
        $mockQuizJson = json_encode([
            [
                'nomor' => 1,
                'pertanyaan' => 'Berapa durasi kontak mata ideal per orang dalam public speaking menurut materi?',
                'pilihan' => [
                    'A' => '1-2 detik',
                    'B' => '3-5 detik',
                    'C' => '10-15 detik',
                    'D' => 'Tidak perlu kontak mata',
                ],
                'jawaban_benar' => 'B',
                'penjelasan' => 'Materi menyatakan kontak mata ideal adalah 3-5 detik per orang untuk membangun koneksi.',
            ],
            [
                'nomor' => 2,
                'pertanyaan' => 'Apa saja 3 bagian utama struktur presentasi yang baik?',
                'pilihan' => [
                    'A' => 'Pembuka, Isi, dan Penutup',
                    'B' => 'Judul, Lampiran, dan Penutup',
                    'C' => 'Salam, Doa, dan Penutup',
                    'D' => 'Tanya, Jawab, dan Kuis',
                ],
                'jawaban_benar' => 'A',
                'penjelasan' => 'Sesuai materi, struktur terdiri dari Hook (Pembuka), 3 Poin Utama (Isi), dan Call to Action (Penutup).',
            ],
        ]);

        // Simulasikan Gemini mengembalikan JSON di dalam codeblock markdown
        $rawGeminiText = "```json\n".$mockQuizJson."\n```";

        Http::fake([
            'https://generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    [
                        'content' => [
                            'parts' => [
                                ['text' => $rawGeminiText],
                            ],
                        ],
                    ],
                ],
                'usageMetadata' => [
                    'promptTokenCount' => 200,
                    'candidatesTokenCount' => 120,
                    'totalTokenCount' => 320,
                ],
            ], 200),
        ]);

        $response = $this->actingAs($this->anggota, 'sanctum')
            ->postJson('/api/agen/kuis-materi', [
                'materi_id' => $this->materi->id,
                'jumlah_soal' => 2,
            ]);

        $response->assertOk()
            ->assertJsonStructure([
                'message',
                'data' => [
                    'materi_id',
                    'judul_materi',
                    'jumlah_soal',
                    'soal' => [
                        '*' => [
                            'nomor',
                            'pertanyaan',
                            'pilihan' => ['A', 'B', 'C', 'D'],
                            'jawaban_benar',
                            'penjelasan',
                        ],
                    ],
                    'sisa_jatah',
                    'token_usage',
                ],
            ]);

        expect($response->json('data.jumlah_soal'))->toBe(2)
            ->and($response->json('data.soal.0.jawaban_benar'))->toBe('B')
            ->and($response->json('data.soal.1.jawaban_benar'))->toBe('A');

        // Pastikan Gemini menerima prompt dengan materi dan permintaan 2 soal
        Http::assertSent(function ($request) {
            $text = $request->data()['contents'][0]['parts'][0]['text'];

            return str_contains($text, '2 soal pilihan ganda')
                && str_contains($text, 'Kontak mata dengan audiens')
                && str_contains($text, 'Teknik Public Speaking');
        });

        // Verifikasi jatah pemakaian kuota tercatat
        $todayStr = Carbon::now('Asia/Jakarta')->toDateString();
        $terpakai = JatahPemakaianAgen::where('user_id', $this->anggota->id)
            ->where('jenis_fitur', 'kuis')
            ->whereDate('tanggal', $todayStr)
            ->value('jumlah_pemakaian');

        expect($terpakai)->toBe(1);
    }

    public function test_penanganan_kegagalan_jika_format_json_gemini_rusak(): void
    {
        Http::fake([
            'https://generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    [
                        'content' => [
                            'parts' => [
                                ['text' => 'Maaf, saya tidak bisa membuat kuis dalam format JSON saat ini.'],
                            ],
                        ],
                    ],
                ],
                'usageMetadata' => ['totalTokenCount' => 30],
            ], 200),
        ]);

        $response = $this->actingAs($this->anggota, 'sanctum')
            ->postJson('/api/agen/kuis-materi', [
                'materi_id' => $this->materi->id,
            ]);

        $response->assertStatus(502);
        expect($response->json('message'))->toContain('Gagal membuat kuis dengan Agen');

        // Jatah TIDAK boleh terpotong saat gagal
        $todayStr = Carbon::now('Asia/Jakarta')->toDateString();
        $terpakai = JatahPemakaianAgen::where('user_id', $this->anggota->id)
            ->where('jenis_fitur', 'kuis')
            ->whereDate('tanggal', $todayStr)
            ->value('jumlah_pemakaian');

        expect($terpakai)->toBeNull();
    }

    public function test_kuis_ditolak_429_jika_jatah_habis_tanpa_memanggil_gemini(): void
    {
        Http::fake();

        $fitur = 'kuis';
        $limit = config("agen.limits.{$fitur}", 5);
        $today = Carbon::now('Asia/Jakarta')->toDateString();

        JatahPemakaianAgen::create([
            'user_id' => $this->anggota->id,
            'jenis_fitur' => $fitur,
            'tanggal' => $today,
            'jumlah_pemakaian' => $limit,
        ]);

        $response = $this->actingAs($this->anggota, 'sanctum')
            ->postJson('/api/agen/kuis-materi', [
                'materi_id' => $this->materi->id,
            ]);

        $response->assertStatus(429)
            ->assertJson([
                'message' => 'Batas pemakaian harian untuk fitur "Bikin Kuis Materi" telah tercapai. Jatah akan direset besok.',
                'jenis_fitur' => $fitur,
                'sisa_jatah' => 0,
            ]);

        Http::assertNothingSent();
    }
}
