<?php

use App\Enums\Divisi;
use App\Enums\Jabatan;
use App\Enums\MetodeAbsensi;
use App\Enums\Role;
use App\Enums\StatusAbsensi;
use App\Enums\StatusKegiatan;
use App\Models\AbsensiKegiatan;
use App\Models\AnggotaProfile;
use App\Models\KategoriKegiatan;
use App\Models\Kegiatan;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('local');

    // Default kategori
    $this->kategori = KategoriKegiatan::firstOrCreate(
        ['slug' => 'kumpul-rutin'],
        ['nama' => 'Kumpul Rutin', 'deskripsi' => 'Kumpul mingguan']
    );

    // Kegiatan aktif hari ini (rentang jam 00:00 - 23:59 WIB)
    $today = Carbon::now('Asia/Jakarta')->format('Y-m-d');
    $this->kegiatanAktif = Kegiatan::create([
        'kategori_id' => $this->kategori->id,
        'nama_kegiatan' => 'Kumpul Rutin Riset IoT',
        'slug' => 'kumpul-rutin-riset-iot-'.uniqid(),
        'deskripsi' => 'Latihan dan eksperimen mikrokontroler.',
        'lokasi' => 'Lab Komputer',
        'tipe_lokasi' => 'offline',
        'tanggal_mulai' => $today,
        'tanggal_selesai' => $today,
        'waktu_mulai' => '00:00:00',
        'waktu_selesai' => '23:59:59',
        'kuota_peserta' => 30,
        'is_public' => false,
        'status' => StatusKegiatan::Direncanakan,
    ]);

    // Helper membuat anggota aktif
    $this->createAnggotaAktif = function (array $profileOverrides = []) {
        $user = User::factory()->create(['role' => Role::Anggota]);
        AnggotaProfile::create(array_merge([
            'user_id' => $user->id,
            'kelas' => 'XI RPL 1',
            'jurusan' => 'Rekayasa Perangkat Lunak',
            'angkatan' => '2026/2027',
            'status' => 'aktif',
            'divisi' => Divisi::Robotika->value,
            'jabatan' => Jabatan::Anggota->value,
        ], $profileOverrides));

        return $user;
    };

    // Helper membuat pengurus
    $this->createPengurus = function (array $profileOverrides = []) {
        $user = User::factory()->create(['role' => Role::Pengurus]);
        AnggotaProfile::create(array_merge([
            'user_id' => $user->id,
            'kelas' => 'XII RPL 2',
            'jurusan' => 'Rekayasa Perangkat Lunak',
            'angkatan' => '2025/2026',
            'status' => 'aktif',
            'divisi' => Divisi::Pendidikan->value,
            'jabatan' => Jabatan::Anggota->value,
        ], $profileOverrides));

        return $user;
    };
});

/* =========================================================================
 * PENGUJIAN ABSEN MANDIRI
 * ========================================================================= */

test('anggota aktif berhasil absen mandiri di dalam rentang waktu dengan foto', function () {
    $anggota = ($this->createAnggotaAktif)();
    $foto = UploadedFile::fake()->image('bukti_kehadiran.jpg', 600, 600);

    $response = $this->actingAs($anggota, 'sanctum')
        ->postJson("/api/kegiatan/{$this->kegiatanAktif->id}/absensi", [
            'foto' => $foto,
            'catatan' => 'Hadir tepat waktu di lab.',
        ]);

    $response->assertCreated()
        ->assertJsonPath('data.status', 'hadir')
        ->assertJsonPath('data.metode', 'mandiri')
        ->assertJsonPath('data.user_id', $anggota->id)
        ->assertJsonPath('data.has_foto_bukti', true);

    $this->assertDatabaseHas('absensi_kegiatan', [
        'kegiatan_id' => $this->kegiatanAktif->id,
        'user_id' => $anggota->id,
        'status' => 'hadir',
        'metode' => 'mandiri',
    ]);
});

test('absen mandiri gagal jika di luar rentang waktu kegiatan', function () {
    $anggota = ($this->createAnggotaAktif)();
    $foto = UploadedFile::fake()->image('bukti.jpg');

    // Kegiatan yang sudah selesai kemarin
    $kemarin = Carbon::now('Asia/Jakarta')->subDays(2)->format('Y-m-d');
    $kegiatanLampau = Kegiatan::create([
        'kategori_id' => $this->kategori->id,
        'nama_kegiatan' => 'Kegiatan Lampau',
        'slug' => 'kegiatan-lampau-'.uniqid(),
        'deskripsi' => 'Deskripsi kegiatan yang sudah selesai.',
        'lokasi' => 'Aula',
        'tipe_lokasi' => 'offline',
        'tanggal_mulai' => $kemarin,
        'tanggal_selesai' => $kemarin,
        'waktu_mulai' => '08:00:00',
        'waktu_selesai' => '10:00:00',
        'status' => StatusKegiatan::Selesai,
    ]);

    $response = $this->actingAs($anggota, 'sanctum')
        ->postJson("/api/kegiatan/{$kegiatanLampau->id}/absensi", [
            'foto' => $foto,
        ]);

    $response->assertStatus(422)
        ->assertJsonStructure(['message', 'rentang_kegiatan']);
});

test('absen mandiri gagal tanpa foto bukti', function () {
    $anggota = ($this->createAnggotaAktif)();

    $response = $this->actingAs($anggota, 'sanctum')
        ->postJson("/api/kegiatan/{$this->kegiatanAktif->id}/absensi", [
            'catatan' => 'Lupa foto',
        ]);

    $response->assertStatus(422)
        ->assertJsonValidationErrors(['foto']);
});

test('absen mandiri ditolak dengan 409 jika sudah pernah absen', function () {
    $anggota = ($this->createAnggotaAktif)();
    $foto1 = UploadedFile::fake()->image('bukti1.jpg');
    $foto2 = UploadedFile::fake()->image('bukti2.jpg');

    // Absen pertama kali sukses
    $this->actingAs($anggota, 'sanctum')
        ->postJson("/api/kegiatan/{$this->kegiatanAktif->id}/absensi", ['foto' => $foto1])
        ->assertCreated();

    // Absen kedua kali harus 409
    $this->actingAs($anggota, 'sanctum')
        ->postJson("/api/kegiatan/{$this->kegiatanAktif->id}/absensi", ['foto' => $foto2])
        ->assertStatus(409);
});

test('absen mandiri gagal jika role bukan anggota atau pengurus aktif', function () {
    $mentor = User::factory()->create(['role' => Role::Mentor]);
    $foto = UploadedFile::fake()->image('bukti.jpg');

    $this->actingAs($mentor, 'sanctum')
        ->postJson("/api/kegiatan/{$this->kegiatanAktif->id}/absensi", ['foto' => $foto])
        ->assertForbidden();
});

/* =========================================================================
 * PENGUJIAN ABSEN DIWAKILKAN
 * ========================================================================= */

test('pengurus divisi Pendidikan berhasil mencatat absen diwakilkan', function () {
    $pengurusPendidikan = ($this->createPengurus)([
        'divisi' => 'Pendidikan',
        'jabatan' => 'anggota',
    ]);

    $anggota = ($this->createAnggotaAktif)();

    $response = $this->actingAs($pengurusPendidikan, 'sanctum')
        ->postJson("/api/kegiatan/{$this->kegiatanAktif->id}/absensi/diwakilkan", [
            'user_id' => $anggota->id,
            'status' => 'hadir',
            'alasan_diwakilkan' => 'Baterai HP anggota habis di lokasi latihan.',
        ]);

    $response->assertCreated()
        ->assertJsonPath('data.status', 'hadir')
        ->assertJsonPath('data.metode', 'diwakilkan')
        ->assertJsonPath('data.dicatat_oleh', $pengurusPendidikan->id);
});

test('pengurus dengan masing-masing jabatan inti berhasil mencatat absen diwakilkan', function () {
    $jabatanIntiList = ['ketua', 'wakil', 'sekretaris', 'bendahara'];

    foreach ($jabatanIntiList as $jabatan) {
        $pengurus = ($this->createPengurus)([
            'divisi' => 'Multimedia', // Bukan Pendidikan, tapi jabatan inti
            'jabatan' => $jabatan,
        ]);

        $targetAnggota = ($this->createAnggotaAktif)();

        $response = $this->actingAs($pengurus, 'sanctum')
            ->postJson("/api/kegiatan/{$this->kegiatanAktif->id}/absensi/diwakilkan", [
                'user_id' => $targetAnggota->id,
                'status' => 'izin',
                'alasan_diwakilkan' => "Izin dinas disampaikan ke {$jabatan}.",
            ]);

        $response->assertCreated()
            ->assertJsonPath('data.status', 'izin')
            ->assertJsonPath('data.metode', 'diwakilkan');
    }
});

test('pengurus divisi lain tanpa jabatan inti ditolak mencatat absen diwakilkan (403)', function () {
    $pengurusBiasa = ($this->createPengurus)([
        'divisi' => 'Robotika', // Bukan Pendidikan
        'jabatan' => 'anggota',  // Bukan jabatan inti
    ]);

    $anggota = ($this->createAnggotaAktif)();

    $this->actingAs($pengurusBiasa, 'sanctum')
        ->postJson("/api/kegiatan/{$this->kegiatanAktif->id}/absensi/diwakilkan", [
            'user_id' => $anggota->id,
            'status' => 'hadir',
            'alasan_diwakilkan' => 'Alasan coba-coba.',
        ])
        ->assertForbidden();
});

test('anggota biasa dan mentor ditolak mencatat absen diwakilkan (403)', function () {
    $anggotaBiasa = ($this->createAnggotaAktif)();
    $mentor = User::factory()->create(['role' => Role::Mentor]);
    $target = ($this->createAnggotaAktif)();

    $this->actingAs($anggotaBiasa, 'sanctum')
        ->postJson("/api/kegiatan/{$this->kegiatanAktif->id}/absensi/diwakilkan", [
            'user_id' => $target->id,
            'status' => 'hadir',
            'alasan_diwakilkan' => 'Bantu teman',
        ])
        ->assertForbidden();

    $this->actingAs($mentor, 'sanctum')
        ->postJson("/api/kegiatan/{$this->kegiatanAktif->id}/absensi/diwakilkan", [
            'user_id' => $target->id,
            'status' => 'hadir',
            'alasan_diwakilkan' => 'Dicatat mentor',
        ])
        ->assertForbidden();
});

test('pencatat diwakilkan tidak boleh mengabsenkan diri sendiri (422)', function () {
    $admin = User::factory()->create(['role' => Role::Admin]);

    $this->actingAs($admin, 'sanctum')
        ->postJson("/api/kegiatan/{$this->kegiatanAktif->id}/absensi/diwakilkan", [
            'user_id' => $admin->id,
            'status' => 'hadir',
            'alasan_diwakilkan' => 'Absen sendiri lewat diwakilkan',
        ])
        ->assertStatus(422)
        ->assertJsonPath('message', 'Pencatat tidak boleh sama dengan anggota yang diabsen. Silakan gunakan jalur absen mandiri.');
});

test('absen diwakilkan gagal tanpa alasan_diwakilkan (422)', function () {
    $admin = User::factory()->create(['role' => Role::Admin]);
    $target = ($this->createAnggotaAktif)();

    $this->actingAs($admin, 'sanctum')
        ->postJson("/api/kegiatan/{$this->kegiatanAktif->id}/absensi/diwakilkan", [
            'user_id' => $target->id,
            'status' => 'hadir',
        ])
        ->assertStatus(422)
        ->assertJsonValidationErrors(['alasan_diwakilkan']);
});

test('absen diwakilkan sukses tanpa foto bukti (foto opsional)', function () {
    $admin = User::factory()->create(['role' => Role::Admin]);
    $target = ($this->createAnggotaAktif)();

    $response = $this->actingAs($admin, 'sanctum')
        ->postJson("/api/kegiatan/{$this->kegiatanAktif->id}/absensi/diwakilkan", [
            'user_id' => $target->id,
            'status' => 'sakit',
            'alasan_diwakilkan' => 'Keluarga mengabarkan via WhatsApp bahwa sedang demam.',
        ]);

    $response->assertCreated()
        ->assertJsonPath('data.status', 'sakit')
        ->assertJsonPath('data.has_foto_bukti', false);
});

/* =========================================================================
 * PENGUJIAN HAK AKSES DAN KEAMANAN FOTO
 * ========================================================================= */

test('anggota tidak bisa melihat daftar absensi seluruh anggota pada kegiatan (403)', function () {
    $anggota = ($this->createAnggotaAktif)();

    $this->actingAs($anggota, 'sanctum')
        ->getJson("/api/kegiatan/{$this->kegiatanAktif->id}/absensi")
        ->assertForbidden();
});

test('admin, mentor, dan pengurus dapat melihat daftar absensi kegiatan', function () {
    $admin = User::factory()->create(['role' => Role::Admin]);
    $mentor = User::factory()->create(['role' => Role::Mentor]);
    $pengurus = User::factory()->create(['role' => Role::Pengurus]);

    $this->actingAs($admin, 'sanctum')
        ->getJson("/api/kegiatan/{$this->kegiatanAktif->id}/absensi")
        ->assertOk()
        ->assertJsonStructure(['kegiatan', 'total_tercatat', 'total_belum_absen', 'absensi', 'belum_absen']);

    $this->actingAs($mentor, 'sanctum')
        ->getJson("/api/kegiatan/{$this->kegiatanAktif->id}/absensi")
        ->assertOk();

    $this->actingAs($pengurus, 'sanctum')
        ->getJson("/api/kegiatan/{$this->kegiatanAktif->id}/absensi")
        ->assertOk();
});

test('anggota dapat melihat riwayat absensinya sendiri di absensi/saya', function () {
    $anggota = ($this->createAnggotaAktif)();

    AbsensiKegiatan::create([
        'kegiatan_id' => $this->kegiatanAktif->id,
        'user_id' => $anggota->id,
        'status' => StatusAbsensi::Hadir,
        'metode' => MetodeAbsensi::Mandiri,
        'waktu_absen' => now(),
    ]);

    $response = $this->actingAs($anggota, 'sanctum')
        ->getJson('/api/absensi/saya')
        ->assertOk();

    $this->assertCount(1, $response->json('data'));
    $this->assertEquals($anggota->id, $response->json('data.0.user_id'));
});

test('foto bukti tidak bisa diakses oleh anggota lain yang tidak berhak (403)', function () {
    $pemilik = ($this->createAnggotaAktif)();
    $orangLain = ($this->createAnggotaAktif)();

    // Simpan file dummy di disk local
    $path = 'absensi_bukti/test_foto.jpg';
    Storage::disk('local')->put($path, 'dummy-image-content');

    $absensi = AbsensiKegiatan::create([
        'kegiatan_id' => $this->kegiatanAktif->id,
        'user_id' => $pemilik->id,
        'status' => StatusAbsensi::Hadir,
        'metode' => MetodeAbsensi::Mandiri,
        'foto_bukti_path' => $path,
        'waktu_absen' => now(),
    ]);

    // Pemilik berhak melihat fotonya
    $this->actingAs($pemilik, 'sanctum')
        ->get("/api/absensi/{$absensi->id}/foto")
        ->assertOk();

    // Orang lain ditolak
    $this->actingAs($orangLain, 'sanctum')
        ->get("/api/absensi/{$absensi->id}/foto")
        ->assertForbidden();
});

/* =========================================================================
 * PENGUJIAN EDIT & HAPUS ABSENSI (KHUSUS ADMIN)
 * ========================================================================= */

test('hanya admin yang dapat mengedit absensi', function () {
    $anggota = ($this->createAnggotaAktif)();
    $pengurus = User::factory()->create(['role' => Role::Pengurus]);
    $admin = User::factory()->create(['role' => Role::Admin]);

    $absensi = AbsensiKegiatan::create([
        'kegiatan_id' => $this->kegiatanAktif->id,
        'user_id' => $anggota->id,
        'status' => StatusAbsensi::Alpa,
        'metode' => MetodeAbsensi::Diwakilkan,
        'alasan_diwakilkan' => 'Awalnya tidak ada kabar',
        'waktu_absen' => now(),
    ]);

    // Pengurus mencoba update -> 403
    $this->actingAs($pengurus, 'sanctum')
        ->patchJson("/api/absensi/{$absensi->id}", [
            'status' => 'izin',
            'alasan_diwakilkan' => 'Koreksi pengurus',
        ])
        ->assertForbidden();

    // Admin update -> Sukses 200
    $this->actingAs($admin, 'sanctum')
        ->patchJson("/api/absensi/{$absensi->id}", [
            'status' => 'izin',
            'alasan_diwakilkan' => 'Koreksi admin: surat izin diterima',
        ])
        ->assertOk()
        ->assertJsonPath('data.status', 'izin');

    $this->assertDatabaseHas('absensi_kegiatan', [
        'id' => $absensi->id,
        'status' => 'izin',
    ]);
});

test('hanya admin yang dapat menghapus absensi', function () {
    $anggota = ($this->createAnggotaAktif)();
    $admin = User::factory()->create(['role' => Role::Admin]);

    $absensi = AbsensiKegiatan::create([
        'kegiatan_id' => $this->kegiatanAktif->id,
        'user_id' => $anggota->id,
        'status' => StatusAbsensi::Hadir,
        'metode' => MetodeAbsensi::Mandiri,
        'waktu_absen' => now(),
    ]);

    // Anggota mencoba hapus -> 403
    $this->actingAs($anggota, 'sanctum')
        ->deleteJson("/api/absensi/{$absensi->id}")
        ->assertForbidden();

    // Admin hapus -> 200
    $this->actingAs($admin, 'sanctum')
        ->deleteJson("/api/absensi/{$absensi->id}")
        ->assertOk();

    $this->assertDatabaseMissing('absensi_kegiatan', [
        'id' => $absensi->id,
    ]);
});

test('Kegiatan::jumlahHadir menghitung jumlah absensi berstatus hadir dengan benar', function () {
    $anggota1 = ($this->createAnggotaAktif)();
    $anggota2 = ($this->createAnggotaAktif)();
    $anggota3 = ($this->createAnggotaAktif)();

    AbsensiKegiatan::create([
        'kegiatan_id' => $this->kegiatanAktif->id,
        'user_id' => $anggota1->id,
        'status' => StatusAbsensi::Hadir,
        'metode' => MetodeAbsensi::Mandiri,
        'waktu_absen' => now(),
    ]);

    AbsensiKegiatan::create([
        'kegiatan_id' => $this->kegiatanAktif->id,
        'user_id' => $anggota2->id,
        'status' => StatusAbsensi::Hadir,
        'metode' => MetodeAbsensi::Diwakilkan,
        'alasan_diwakilkan' => 'Diabsenkan',
        'waktu_absen' => now(),
    ]);

    AbsensiKegiatan::create([
        'kegiatan_id' => $this->kegiatanAktif->id,
        'user_id' => $anggota3->id,
        'status' => StatusAbsensi::Izin,
        'metode' => MetodeAbsensi::Diwakilkan,
        'alasan_diwakilkan' => 'Sakit',
        'waktu_absen' => now(),
    ]);

    expect($this->kegiatanAktif->jumlahHadir())->toBe(2);
});
