<?php

use App\Enums\Role;
use App\Enums\StatusAbsensi;
use App\Enums\StatusKegiatan;
use App\Models\AbsensiKegiatan;
use App\Models\AnggotaProfile;
use App\Models\JatahPemakaianAgen;
use App\Models\KategoriKegiatan;
use App\Models\Kegiatan;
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
        ['slug' => 'kumpul-rutin'],
        ['nama' => 'Kumpul Rutin']
    );

    // Buat 5 kegiatan kumpul rutin
    $this->kegiatanList = [];
    $today = Carbon::now('Asia/Jakarta');
    for ($i = 5; $i >= 1; $i--) {
        $tgl = $today->copy()->subDays($i * 7)->format('Y-m-d');
        $this->kegiatanList[] = Kegiatan::create([
            'kategori_id' => $this->kategori->id,
            'nama_kegiatan' => "Kumpul Rutin Sesi {$i}",
            'slug' => "kumpul-rutin-sesi-{$i}-".uniqid(),
            'deskripsi' => "Deskripsi {$i}",
            'tujuan' => "Tujuan {$i}",
            'lokasi' => 'Lab Komputer',
            'tipe_lokasi' => 'offline',
            'tanggal_mulai' => $tgl,
            'tanggal_selesai' => $tgl,
            'waktu_mulai' => '08:00:00',
            'waktu_selesai' => '11:00:00',
            'status' => StatusKegiatan::Selesai,
        ]);
    }

    // Helper membuat anggota aktif dengan profil
    $this->buatAnggota = function (string $nama) {
        $u = User::factory()->create([
            'name' => $nama,
            'role' => Role::Anggota,
        ]);
        AnggotaProfile::create([
            'user_id' => $u->id,
            'kelas' => 'XI RPL 1',
            'jurusan' => 'RPL',
            'status' => 'aktif',
        ]);

        return $u;
    };
});

test('tamu yang belum terautentikasi ditolak 401', function () {
    $this->getJson('/api/agen/status-anggota')->assertUnauthorized();
});

test('role anggota WAJIB ditolak 403 saat mengakses analisis status anggota', function () {
    $this->actingAs($this->anggota, 'sanctum')
        ->getJson('/api/agen/status-anggota')
        ->assertForbidden();
});

test('mentor dan pengurus dapat mengakses status anggota dan logika deterministik PHP menghitung aktif dan pasif secara akurat', function () {
    // Anggota 1 (Ahmad): Hadir di 5 dari 5 kegiatan -> Status HARUS 'aktif'
    $ahmad = ($this->buatAnggota)('Ahmad');
    foreach ($this->kegiatanList as $keg) {
        AbsensiKegiatan::create([
            'kegiatan_id' => $keg->id,
            'user_id' => $ahmad->id,
            'status' => StatusAbsensi::Hadir->value,
            'metode' => 'mandiri',
            'waktu_absen' => now('Asia/Jakarta'),
        ]);
    }

    // Anggota 2 (Budi): Hadir 1, Alpa 4 -> Status HARUS 'pasif'
    $budi = ($this->buatAnggota)('Budi');
    AbsensiKegiatan::create([
        'kegiatan_id' => $this->kegiatanList[0]->id,
        'user_id' => $budi->id,
        'status' => StatusAbsensi::Hadir->value,
        'metode' => 'mandiri',
        'waktu_absen' => now('Asia/Jakarta'),
    ]);
    // 4 kegiatan lainnya tidak ada absensi (dihitung alpa otomatis)

    // Anggota 3 (Citra): Hadir 3, Alpa 2 -> Status HARUS 'berisiko_pasif'
    $citra = ($this->buatAnggota)('Citra');
    for ($i = 0; $i < 3; $i++) {
        AbsensiKegiatan::create([
            'kegiatan_id' => $this->kegiatanList[$i]->id,
            'user_id' => $citra->id,
            'status' => StatusAbsensi::Hadir->value,
            'metode' => 'mandiri',
            'waktu_absen' => now('Asia/Jakarta'),
        ]);
    }

    Http::fake([
        'https://generativelanguage.googleapis.com/*' => Http::response([
            'candidates' => [
                [
                    'content' => [
                        'parts' => [
                            [
                                'text' => 'Berdasarkan evaluasi terhadap 5 kegiatan terakhir, mayoritas anggota aktif namun terdapat 1 anggota pasif dan 1 berisiko pasif yang perlu pendekatan personal.',
                            ],
                        ],
                    ],
                ],
            ],
            'usageMetadata' => [
                'promptTokenCount' => 60,
                'candidatesTokenCount' => 80,
                'thoughtsTokenCount' => 0,
                'totalTokenCount' => 140,
            ],
        ], 200),
    ]);

    $response = $this->actingAs($this->mentor, 'sanctum')
        ->getJson('/api/agen/status-anggota');

    $response->assertOk()
        ->assertJsonStructure([
            'message',
            'data' => [
                'total_anggota_dianalisis',
                'kegiatan_dianalisis_count',
                'ringkasan_status' => ['aktif', 'berisiko_pasif', 'pasif'],
                'ambang_batas' => ['basis_kegiatan', 'kriteria_aktif', 'kriteria_berisiko', 'kriteria_pasif'],
                'daftar_anggota' => [
                    '*' => ['user_id', 'nama', 'kelas', 'jurusan', 'kehadiran', 'status_keaktifan'],
                ],
                'narasi_evaluasi',
                'sisa_jatah',
                'token_usage',
            ],
        ]);

    // Verifikasi ringkasan
    expect($response->json('data.ringkasan_status.aktif'))->toBe(1)
        ->and($response->json('data.ringkasan_status.pasif'))->toBe(1)
        ->and($response->json('data.ringkasan_status.berisiko_pasif'))->toBe(1);

    // Verifikasi per anggota
    $daftar = collect($response->json('data.daftar_anggota'))->keyBy('nama');
    expect($daftar['Ahmad']['status_keaktifan'])->toBe('aktif')
        ->and($daftar['Budi']['status_keaktifan'])->toBe('pasif')
        ->and($daftar['Citra']['status_keaktifan'])->toBe('berisiko_pasif');

    // Pastikan angka ringkasan dikirimkan ke prompt Gemini
    Http::assertSent(function ($request) {
        $text = $request->data()['contents'][0]['parts'][0]['text'];

        return str_contains($text, 'Anggota Berstatus Aktif: 1')
            && str_contains($text, 'Anggota Berisiko Pasif: 1')
            && str_contains($text, 'Anggota Pasif: 1');
    });

    // Kuota tercatat
    $todayStr = Carbon::now('Asia/Jakarta')->toDateString();
    $terpakai = JatahPemakaianAgen::where('user_id', $this->mentor->id)
        ->where('jenis_fitur', 'status_anggota')
        ->whereDate('tanggal', $todayStr)
        ->value('jumlah_pemakaian');

    expect($terpakai)->toBe(1);
});

test('pengurus juga dapat mengakses analisis status anggota', function () {
    Http::fake([
        'https://generativelanguage.googleapis.com/*' => Http::response([
            'candidates' => [
                [
                    'content' => [
                        'parts' => [['text' => 'Ringkasan keaktifan anggota untuk pengurus.']],
                    ],
                ],
            ],
            'usageMetadata' => ['totalTokenCount' => 50],
        ], 200),
    ]);

    $this->actingAs($this->pengurus, 'sanctum')
        ->getJson('/api/agen/status-anggota')
        ->assertOk();
});

test('analisis status anggota ditolak 429 jika jatah habis TANPA memanggil gemini', function () {
    Http::fake();

    $fitur = 'status_anggota';
    $limit = config("agen.limits.{$fitur}", 5);
    $today = Carbon::now('Asia/Jakarta')->toDateString();

    JatahPemakaianAgen::create([
        'user_id' => $this->mentor->id,
        'jenis_fitur' => $fitur,
        'tanggal' => $today,
        'jumlah_pemakaian' => $limit,
    ]);

    $response = $this->actingAs($this->mentor, 'sanctum')
        ->getJson('/api/agen/status-anggota');

    $response->assertStatus(429)
        ->assertJson([
            'message' => 'Batas pemakaian harian untuk fitur "Analisis Status Anggota" telah tercapai. Jatah akan direset besok.',
            'jenis_fitur' => $fitur,
            'sisa_jatah' => 0,
        ]);

    Http::assertNothingSent();
});
