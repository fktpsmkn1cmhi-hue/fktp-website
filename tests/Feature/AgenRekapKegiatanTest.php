<?php

use App\Enums\Role;
use App\Enums\StatusAbsensi;
use App\Enums\StatusKegiatan;
use App\Models\AbsensiKegiatan;
use App\Models\JatahPemakaianAgen;
use App\Models\KategoriKegiatan;
use App\Models\Kegiatan;
use App\Models\LaporanKegiatan;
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

    $today = Carbon::now('Asia/Jakarta')->format('Y-m-d');
    $this->kegiatan = Kegiatan::create([
        'kategori_id' => $this->kategori->id,
        'nama_kegiatan' => 'Kumpul Rutin Belajar Coding Web',
        'slug' => 'kumpul-rutin-coding-web-'.uniqid(),
        'deskripsi' => 'Belajar dasar HTML & CSS',
        'tujuan' => 'Siswa mampu membuat halaman web sederhana',
        'lokasi' => 'Lab Komputer 1',
        'tipe_lokasi' => 'offline',
        'tanggal_mulai' => $today,
        'tanggal_selesai' => $today,
        'waktu_mulai' => '08:00:00',
        'waktu_selesai' => '11:00:00',
        'status' => StatusKegiatan::Selesai,
    ]);

    // Buat data absensi (3 Hadir, 1 Izin, 1 Sakit, 1 Alpa)
    $makeAbsensi = function (string $status) {
        $u = User::factory()->create(['role' => Role::Anggota]);
        AbsensiKegiatan::create([
            'kegiatan_id' => $this->kegiatan->id,
            'user_id' => $u->id,
            'status' => $status,
            'metode' => 'mandiri',
            'waktu_absen' => now('Asia/Jakarta'),
        ]);
    };

    $makeAbsensi(StatusAbsensi::Hadir->value);
    $makeAbsensi(StatusAbsensi::Hadir->value);
    $makeAbsensi(StatusAbsensi::Hadir->value);
    $makeAbsensi(StatusAbsensi::Izin->value);
    $makeAbsensi(StatusAbsensi::Sakit->value);
    $makeAbsensi(StatusAbsensi::Alpa->value);
});

test('tamu yang belum terautentikasi ditolak 401', function () {
    $this->getJson("/api/agen/rekap-kegiatan/{$this->kegiatan->id}")
        ->assertUnauthorized();
});

test('role anggota ditolak 403 saat mengakses rekap kegiatan', function () {
    $this->actingAs($this->anggota, 'sanctum')
        ->getJson("/api/agen/rekap-kegiatan/{$this->kegiatan->id}")
        ->assertForbidden();
});

test('mentor berhasil mendapatkan draf narasi rekap kegiatan berdasarkan statistik absensi', function () {
    Http::fake([
        'https://generativelanguage.googleapis.com/*' => Http::response([
            'candidates' => [
                [
                    'content' => [
                        'parts' => [
                            ['text' => 'Kegiatan Kumpul Rutin Belajar Coding Web berjalan dengan sukses dan dihadiri oleh 3 peserta, sementara 1 izin, 1 sakit, dan 1 alpa.'],
                        ],
                    ],
                ],
            ],
            'usageMetadata' => [
                'promptTokenCount' => 40,
                'candidatesTokenCount' => 60,
                'thoughtsTokenCount' => 0,
                'totalTokenCount' => 100,
            ],
        ], 200),
    ]);

    $response = $this->actingAs($this->mentor, 'sanctum')
        ->getJson("/api/agen/rekap-kegiatan/{$this->kegiatan->id}");

    $response->assertOk()
        ->assertJsonStructure([
            'message',
            'data' => [
                'kegiatan_id',
                'nama_kegiatan',
                'statistik_kehadiran' => ['total_terdata', 'hadir', 'izin', 'sakit', 'alpa'],
                'draf_rekap',
                'sisa_jatah',
                'token_usage',
            ],
        ]);

    expect($response->json('data.statistik_kehadiran.total_terdata'))->toBe(6)
        ->and($response->json('data.statistik_kehadiran.hadir'))->toBe(3)
        ->and($response->json('data.statistik_kehadiran.izin'))->toBe(1)
        ->and($response->json('data.statistik_kehadiran.sakit'))->toBe(1)
        ->and($response->json('data.statistik_kehadiran.alpa'))->toBe(1);

    // Pastikan prompt menyertakan angka agregat
    Http::assertSent(function ($request) {
        $text = $request->data()['contents'][0]['parts'][0]['text'];

        return str_contains($text, 'Hadir: 3')
            && str_contains($text, 'Izin: 1')
            && str_contains($text, 'Alpa / Tanpa Keterangan: 1');
    });

    // PENTING: Pastikan TIDAK otomatis menyimpan ke laporan_kegiatan
    expect(LaporanKegiatan::where('kegiatan_id', $this->kegiatan->id)->exists())->toBeFalse();

    // Pemakaian tercatat
    $today = Carbon::now('Asia/Jakarta')->toDateString();
    $terpakai = JatahPemakaianAgen::where('user_id', $this->mentor->id)
        ->where('jenis_fitur', 'rekap_kegiatan')
        ->whereDate('tanggal', $today)
        ->value('jumlah_pemakaian');

    expect($terpakai)->toBe(1);
});

test('rekap kegiatan ditolak 429 jika jatah harian habis TANPA memanggil gemini', function () {
    Http::fake();

    $fitur = 'rekap_kegiatan';
    $limit = config("agen.limits.{$fitur}", 5);
    $today = Carbon::now('Asia/Jakarta')->toDateString();

    JatahPemakaianAgen::create([
        'user_id' => $this->pengurus->id,
        'jenis_fitur' => $fitur,
        'tanggal' => $today,
        'jumlah_pemakaian' => $limit,
    ]);

    $response = $this->actingAs($this->pengurus, 'sanctum')
        ->getJson("/api/agen/rekap-kegiatan/{$this->kegiatan->id}");

    $response->assertStatus(429)
        ->assertJson([
            'message' => 'Batas pemakaian harian untuk fitur "Rekap Kegiatan" telah tercapai. Jatah akan direset besok.',
            'jenis_fitur' => $fitur,
            'sisa_jatah' => 0,
        ]);

    Http::assertNothingSent();
});
