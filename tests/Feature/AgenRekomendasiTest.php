<?php

use App\Enums\Role;
use App\Enums\StatusKegiatan;
use App\Models\JatahPemakaianAgen;
use App\Models\KategoriKegiatan;
use App\Models\Kegiatan;
use App\Models\MateriKegiatan;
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

    $this->kategori = KategoriKegiatan::firstOrCreate(
        ['slug' => 'workshop'],
        ['nama' => 'Workshop']
    );

    // Buat data riwayat kegiatan
    $today = Carbon::now('Asia/Jakarta')->format('Y-m-d');
    Kegiatan::create([
        'kategori_id' => $this->kategori->id,
        'nama_kegiatan' => 'Workshop IoT Smart Garden',
        'slug' => 'workshop-iot-'.uniqid(),
        'deskripsi' => 'Belajar Arduino dan ESP32',
        'tujuan' => 'Membangun sistem siram otomatis',
        'lokasi' => 'Lab Komputer',
        'tipe_lokasi' => 'offline',
        'tanggal_mulai' => $today,
        'tanggal_selesai' => $today,
        'waktu_mulai' => '08:00:00',
        'waktu_selesai' => '11:00:00',
        'status' => StatusKegiatan::Selesai,
    ]);

    // Buat data riwayat materi
    MateriKegiatan::create([
        'uploader_id' => $this->pengurus->id,
        'judul' => 'Pengenalan Sensor Kelembapan Tanah',
        'slug' => 'pengenalan-sensor-'.uniqid(),
        'kategori' => 'IoT & Hardware',
        'deskripsi' => 'Modul panduan sensor',
        'status' => 'publik',
    ]);
});

test('tamu yang belum terautentikasi ditolak 401 pada kedua endpoint rekomendasi', function () {
    $this->getJson('/api/agen/rekomendasi-kegiatan')->assertUnauthorized();
    $this->getJson('/api/agen/rekomendasi-materi')->assertUnauthorized();
});

test('hanya mentor dan admin yang boleh mengakses rekomendasi kegiatan (pengurus dan anggota ditolak 403)', function () {
    $this->actingAs($this->anggota, 'sanctum')
        ->getJson('/api/agen/rekomendasi-kegiatan')
        ->assertForbidden();

    $this->actingAs($this->pengurus, 'sanctum')
        ->getJson('/api/agen/rekomendasi-kegiatan')
        ->assertForbidden();
});

test('hanya pengurus dan admin yang boleh mengakses rekomendasi materi (mentor dan anggota ditolak 403)', function () {
    $this->actingAs($this->anggota, 'sanctum')
        ->getJson('/api/agen/rekomendasi-materi')
        ->assertForbidden();

    $this->actingAs($this->mentor, 'sanctum')
        ->getJson('/api/agen/rekomendasi-materi')
        ->assertForbidden();
});

test('mentor berhasil mendapatkan rekomendasi kegiatan dalam format terstruktur', function () {
    Http::fake([
        'https://generativelanguage.googleapis.com/*' => Http::response([
            'candidates' => [
                [
                    'content' => [
                        'parts' => [
                            [
                                'text' => json_encode([
                                    [
                                        'judul' => 'Hackathon Mini Solusi Sekolah Pintar',
                                        'alasan' => 'Melanjutkan implementasi IoT sebelumnya ke tingkat kompetisi tim.',
                                    ],
                                    [
                                        'judul' => 'Kunjungan Industri ke FabLab',
                                        'alasan' => 'Melihat langsung penerapan mikrokontroler di dunia nyata.',
                                    ],
                                ]),
                            ],
                        ],
                    ],
                ],
            ],
            'usageMetadata' => [
                'promptTokenCount' => 50,
                'candidatesTokenCount' => 70,
                'thoughtsTokenCount' => 0,
                'totalTokenCount' => 120,
            ],
        ], 200),
    ]);

    $response = $this->actingAs($this->mentor, 'sanctum')
        ->getJson('/api/agen/rekomendasi-kegiatan');

    $response->assertOk()
        ->assertJsonStructure([
            'message',
            'data' => [
                'rekomendasi' => [
                    '*' => ['judul', 'alasan'],
                ],
                'sisa_jatah',
                'token_usage',
            ],
        ]);

    $items = $response->json('data.rekomendasi');
    expect($items)->toHaveCount(2)
        ->and($items[0]['judul'])->toBe('Hackathon Mini Solusi Sekolah Pintar')
        ->and($items[1]['judul'])->toBe('Kunjungan Industri ke FabLab');

    // Pastikan riwayat kegiatan terkirim di prompt
    Http::assertSent(function ($request) {
        $text = $request->data()['contents'][0]['parts'][0]['text'];

        return str_contains($text, 'Workshop IoT Smart Garden');
    });

    // Kuota berkurang
    $today = Carbon::now('Asia/Jakarta')->toDateString();
    $terpakai = JatahPemakaianAgen::where('user_id', $this->mentor->id)
        ->where('jenis_fitur', 'rekomendasi')
        ->whereDate('tanggal', $today)
        ->value('jumlah_pemakaian');

    expect($terpakai)->toBe(1);
});

test('pengurus berhasil mendapatkan rekomendasi materi dalam format terstruktur', function () {
    Http::fake([
        'https://generativelanguage.googleapis.com/*' => Http::response([
            'candidates' => [
                [
                    'content' => [
                        'parts' => [
                            [
                                'text' => "```json\n".json_encode([
                                    [
                                        'judul' => 'Protokol Komunikasi MQTT untuk Pemula',
                                        'alasan' => 'Sangat cocok untuk menghubungkan data sensor ke cloud.',
                                    ],
                                    [
                                        'judul' => 'Dasar Desain Dashboard Web IoT',
                                        'alasan' => 'Agar siswa dapat memvisualisasikan data sensor secara real-time.',
                                    ],
                                ])."\n```",
                            ],
                        ],
                    ],
                ],
            ],
            'usageMetadata' => [
                'promptTokenCount' => 45,
                'candidatesTokenCount' => 65,
                'thoughtsTokenCount' => 0,
                'totalTokenCount' => 110,
            ],
        ], 200),
    ]);

    $response = $this->actingAs($this->pengurus, 'sanctum')
        ->getJson('/api/agen/rekomendasi-materi');

    $response->assertOk()
        ->assertJsonStructure([
            'message',
            'data' => [
                'rekomendasi' => [
                    '*' => ['judul', 'alasan'],
                ],
                'sisa_jatah',
                'token_usage',
            ],
        ]);

    $items = $response->json('data.rekomendasi');
    expect($items)->toHaveCount(2)
        ->and($items[0]['judul'])->toBe('Protokol Komunikasi MQTT untuk Pemula');

    // Pastikan riwayat materi terkirim di prompt
    Http::assertSent(function ($request) {
        $text = $request->data()['contents'][0]['parts'][0]['text'];

        return str_contains($text, 'Pengenalan Sensor Kelembapan Tanah');
    });
});

test('rekomendasi ditolak 429 jika jatah habis TANPA memanggil gemini', function () {
    Http::fake();

    $fitur = 'rekomendasi';
    $limit = config("agen.limits.{$fitur}", 5);
    $today = Carbon::now('Asia/Jakarta')->toDateString();

    JatahPemakaianAgen::create([
        'user_id' => $this->mentor->id,
        'jenis_fitur' => $fitur,
        'tanggal' => $today,
        'jumlah_pemakaian' => $limit,
    ]);

    $response = $this->actingAs($this->mentor, 'sanctum')
        ->getJson('/api/agen/rekomendasi-kegiatan');

    $response->assertStatus(429)
        ->assertJson([
            'message' => 'Batas pemakaian harian untuk fitur "Rekomendasi" telah tercapai. Jatah akan direset besok.',
            'jenis_fitur' => $fitur,
            'sisa_jatah' => 0,
        ]);

    Http::assertNothingSent();
});
