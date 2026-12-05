<?php

use App\Enums\Role;
use App\Models\JatahPemakaianAgen;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;

beforeEach(function () {
    Config::set('services.gemini.key', 'fake-gemini-key');
    Config::set('services.gemini.model', 'gemini-3.8-flash');

    $this->admin = User::factory()->create(['role' => Role::Admin]);
    $this->mentor = User::factory()->create(['role' => Role::Mentor]);
    $this->pengurus = User::factory()->create(['role' => Role::Pengurus]);
    $this->anggota = User::factory()->create(['role' => Role::Anggota]);
});

test('tamu yang belum terautentikasi ditolak 401', function () {
    $this->postJson('/api/agen/deskripsi-kegiatan', [
        'nama_kegiatan' => 'Workshop Robotika',
        'poin_kegiatan' => 'Belajar sensor',
    ])->assertUnauthorized();
});

test('role anggota ditolak 403 saat mengakses bantu deskripsi kegiatan', function () {
    $this->actingAs($this->anggota, 'sanctum')
        ->postJson('/api/agen/deskripsi-kegiatan', [
            'nama_kegiatan' => 'Workshop Robotika',
            'poin_kegiatan' => 'Belajar sensor',
        ])->assertForbidden();
});

test('mentor berhasil mendapatkan draf narasi deskripsi kegiatan dari gemini', function () {
    Http::fake([
        'https://generativelanguage.googleapis.com/*' => Http::response([
            'candidates' => [
                [
                    'content' => [
                        'parts' => [
                            ['text' => 'Kegiatan Workshop Robotika ini dirancang untuk memperkenalkan siswa pada teknologi mikrokontroler modern.'],
                        ],
                    ],
                ],
            ],
            'usageMetadata' => [
                'promptTokenCount' => 30,
                'candidatesTokenCount' => 45,
                'thoughtsTokenCount' => 0,
                'totalTokenCount' => 75,
            ],
        ], 200),
    ]);

    $response = $this->actingAs($this->mentor, 'sanctum')
        ->postJson('/api/agen/deskripsi-kegiatan', [
            'nama_kegiatan' => 'Workshop Robotika Tingkat Pemula',
            'tujuan' => 'Melatih dasar pemrograman sensor gerak',
            'poin_kegiatan' => [
                'Pengenalan mikrokontroler',
                'Praktik merangkai sirkuit',
                'Simulasi kode C++',
            ],
        ]);

    $response->assertOk()
        ->assertJsonStructure([
            'message',
            'data' => [
                'nama_kegiatan',
                'draf_deskripsi',
                'sisa_jatah',
                'token_usage' => ['promptTokenCount', 'candidatesTokenCount', 'totalTokenCount'],
            ],
        ]);

    expect($response->json('data.draf_deskripsi'))->toContain('Workshop Robotika');

    // Pastikan pemakaian tercatat di database
    $today = Carbon::now('Asia/Jakarta')->toDateString();
    $terpakai = JatahPemakaianAgen::where('user_id', $this->mentor->id)
        ->where('jenis_fitur', 'deskripsi_kegiatan')
        ->where('tanggal', $today)
        ->value('jumlah_pemakaian');

    expect($terpakai)->toBe(1);
});

test('validasi input nama_kegiatan dan poin_kegiatan', function () {
    $response = $this->actingAs($this->pengurus, 'sanctum')
        ->postJson('/api/agen/deskripsi-kegiatan', [
            'nama_kegiatan' => '',
            'poin_kegiatan' => '',
        ]);

    $response->assertStatus(422)
        ->assertJsonValidationErrors(['nama_kegiatan', 'poin_kegiatan']);
});

test('permintaan ditolak 429 jika jatah habis TANPA memanggil gemini api sama sekali', function () {
    Http::fake();

    $fitur = 'deskripsi_kegiatan';
    $limit = config("agen.limits.{$fitur}", 10);
    $today = Carbon::now('Asia/Jakarta')->toDateString();

    // Isi jatah mentor hingga batas maksimal
    JatahPemakaianAgen::create([
        'user_id' => $this->mentor->id,
        'jenis_fitur' => $fitur,
        'tanggal' => $today,
        'jumlah_pemakaian' => $limit,
    ]);

    $response = $this->actingAs($this->mentor, 'sanctum')
        ->postJson('/api/agen/deskripsi-kegiatan', [
            'nama_kegiatan' => 'Sesi Berlebih',
            'poin_kegiatan' => 'Uji coba kuota habis',
        ]);

    $response->assertStatus(429)
        ->assertJson([
            'message' => 'Batas pemakaian harian untuk fitur "Bantu Deskripsi Kegiatan" telah tercapai. Jatah akan direset besok.',
            'jenis_fitur' => $fitur,
            'sisa_jatah' => 0,
        ]);

    // Penting: Pastikan GeminiService / Http TIDAK dipanggil sama sekali
    Http::assertNothingSent();
});

test('jika gemini error status 502 dikembalikan dan jatah TIDAK dipotong', function () {
    Http::fake([
        'https://generativelanguage.googleapis.com/*' => Http::response('Server Error', 500),
    ]);

    $response = $this->actingAs($this->pengurus, 'sanctum')
        ->postJson('/api/agen/deskripsi-kegiatan', [
            'nama_kegiatan' => 'Uji Coba Gagal',
            'poin_kegiatan' => 'Test error gemini',
        ]);

    $response->assertStatus(502);

    $today = Carbon::now('Asia/Jakarta')->toDateString();
    $terpakai = JatahPemakaianAgen::where('user_id', $this->pengurus->id)
        ->where('jenis_fitur', 'deskripsi_kegiatan')
        ->where('tanggal', $today)
        ->value('jumlah_pemakaian');

    expect($terpakai)->toBeNull();
});
