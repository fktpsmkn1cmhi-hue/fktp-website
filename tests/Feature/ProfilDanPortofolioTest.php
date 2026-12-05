<?php

use App\Models\AnggotaProfile;
use App\Models\Angkatan;
use App\Models\Berita;
use App\Models\DokumentasiKegiatan;
use App\Models\Jurusan;
use App\Models\KategoriBerita;
use App\Models\MateriKegiatan;
use App\Models\Portofolio;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

function makeMemberWithProfile(array $userOverrides = [], array $profileOverrides = []): User
{
    $angkatan = Angkatan::firstOrCreate(
        ['angkatan_fktp' => 1],
        ['angkatan_sekolah' => 51, 'tahun' => 2026]
    );

    $user = User::factory()->create(array_merge([
        'role' => 'anggota',
        'is_verified' => false,
    ], $userOverrides));

    AnggotaProfile::create(array_merge([
        'user_id' => $user->id,
        'kelas' => 'XI RPL 1',
        'jurusan' => 'RPL',
        'jabatan' => 'Anggota Aktif',
        'tanggal_lahir' => '2009-03-12',
        'divisi' => 'Pendidikan',
        'angkatan' => $angkatan->label,
        'angkatan_fktp' => $angkatan->angkatan_fktp,
        'angkatan_sekolah' => $angkatan->angkatan_sekolah,
        'tahun_angkatan' => $angkatan->tahun,
        'bio' => 'Pelajar SMKN 1 Cimahi yang aktif di riset teknologi.',
        'keahlian' => 'Laravel, React, TypeScript',
    ], $profileOverrides));

    return $user->fresh('anggotaProfile');
}

test('halaman profil lengkap anggota dapat diakses secara publik', function () {
    $member = makeMemberWithProfile();

    $this->get(route('profil.show', $member->id))
        ->assertOk();
});

test('tamu diarahkan ke halaman login saat mengakses portofolio dan berkas portofolio', function () {
    Storage::fake('local');

    $owner = makeMemberWithProfile(['is_verified' => true, 'verified_at' => now()]);
    $filePath = Storage::disk('local')->putFile('portofolios/'.$owner->id, UploadedFile::fake()->create('karya.pdf', 100, 'application/pdf'));

    $portofolio = Portofolio::create([
        'user_id' => $owner->id,
        'judul' => 'Sistem Monitoring IoT',
        'deskripsi' => 'Proyek mikrokontroler untuk kebun sekolah.',
        'kategori' => 'IoT',
        'file_path' => $filePath,
        'file_name' => 'karya.pdf',
        'mime_type' => 'application/pdf',
        'file_size' => 102400,
    ]);

    $this->get(route('profil.portofolio', $owner->id))
        ->assertRedirect(route('login'));

    $this->get(route('portofolio.file', $portofolio->id))
        ->assertRedirect(route('login'));
});

test('akun login yang belum diverifikasi admin mendapat status 403 dan pesan menunggu verifikasi', function () {
    Storage::fake('local');

    $owner = makeMemberWithProfile(['is_verified' => true, 'verified_at' => now()]);
    $unverified = makeMemberWithProfile(['is_verified' => false]);

    $filePath = Storage::disk('local')->putFile('portofolios/'.$owner->id, UploadedFile::fake()->create('karya.pdf', 100, 'application/pdf'));

    $portofolio = Portofolio::create([
        'user_id' => $owner->id,
        'judul' => 'Aplikasi Absensi QR',
        'deskripsi' => 'Aplikasi internal kegiatan ekstrakurikuler.',
        'file_path' => $filePath,
        'file_name' => 'karya.pdf',
        'mime_type' => 'application/pdf',
        'file_size' => 102400,
    ]);

    $this->actingAs($unverified)
        ->get(route('profil.portofolio', $owner->id))
        ->assertForbidden()
        ->assertSee('Akunmu menunggu verifikasi');

    $this->actingAs($unverified)
        ->get(route('portofolio.file', $portofolio->id))
        ->assertForbidden();
});

test('akun terverifikasi dapat melihat halaman portofolio dan mengakses berkas privat', function () {
    Storage::fake('local');

    $owner = makeMemberWithProfile(['is_verified' => true, 'verified_at' => now()]);
    $viewer = makeMemberWithProfile(['is_verified' => true, 'verified_at' => now()]);

    $filePath = Storage::disk('local')->putFile('portofolios/'.$owner->id, UploadedFile::fake()->create('presentasi.pdf', 200, 'application/pdf'));

    $portofolio = Portofolio::create([
        'user_id' => $owner->id,
        'judul' => 'Karya Riset AI',
        'deskripsi' => 'Prototipe asisten belajar untuk siswa.',
        'file_path' => $filePath,
        'file_name' => 'presentasi.pdf',
        'mime_type' => 'application/pdf',
        'file_size' => 204800,
    ]);

    $this->actingAs($viewer)
        ->get(route('profil.portofolio', $owner->id))
        ->assertOk();

    $this->actingAs($viewer)
        ->get(route('portofolio.file', $portofolio->id))
        ->assertOk()
        ->assertHeader('X-Content-Type-Options', 'nosniff');
});

test('admin dapat memverifikasi dan mencabut verifikasi akun sementara non-admin ditolak', function () {
    $admin = User::factory()->create([
        'role' => 'admin',
        'is_verified' => true,
        'verified_at' => now(),
    ]);
    $member = makeMemberWithProfile(['is_verified' => false]);
    $otherMember = makeMemberWithProfile(['is_verified' => true, 'verified_at' => now()]);

    $this->actingAs($otherMember)
        ->post(route('admin.users.verify', $member->id))
        ->assertForbidden();

    $this->actingAs($admin)
        ->post(route('admin.users.verify', $member->id))
        ->assertRedirect();

    expect($member->fresh()->is_verified)->toBeTrue();
    expect($member->fresh()->verified_by)->toBe($admin->id);

    $this->actingAs($admin)
        ->post(route('admin.users.unverify', $member->id))
        ->assertRedirect();

    expect($member->fresh()->is_verified)->toBeFalse();
    expect($member->fresh()->verified_at)->toBeNull();
});

test('pemilik profil dapat memperbarui profil dan foto sendiri sementara pengguna lain ditolak', function () {
    Storage::fake('public');

    $owner = makeMemberWithProfile(['is_verified' => true, 'verified_at' => now()]);
    $other = makeMemberWithProfile(['is_verified' => true, 'verified_at' => now()]);
    $angkatan = Angkatan::firstOrFail();

    $this->actingAs($other)
        ->post(route('profil.update-public', $owner->id), [
            'name' => 'Dibajak',
            'kelas' => 'XI RPL 1',
            'jurusan' => 'RPL',
            'jabatan' => 'Anggota',
            'tanggal_lahir' => '2009-03-12',
            'divisi' => 'Pendidikan',
            'angkatan_id' => $angkatan->id,
            'keahlian' => 'Laravel',
        ])
        ->assertForbidden();

    $avatar = UploadedFile::fake()->image('foto-profil.jpg', 400, 400)->size(512);

    $this->actingAs($owner)
        ->post(route('profil.update-public', $owner->id), [
            'name' => 'Raka Pratama',
            'no_hp' => '081234567891',
            'kelas' => 'XI RPL 2',
            'jurusan' => 'RPL',
            'jabatan' => 'Koordinator Media',
            'tanggal_lahir' => '2009-03-12',
            'divisi' => 'Media',
            'angkatan_id' => $angkatan->id,
            'keahlian' => 'UI/UX, React, Tailwind',
            'foto' => $avatar,
        ])
        ->assertRedirect();

    $owner->refresh();
    expect($owner->name)->toBe('Raka Pratama');
    expect($owner->anggotaProfile->divisi)->toBe('Media');
    expect($owner->anggotaProfile->formatted_angkatan)->toBe('Angkatan 1 (@51)');
    expect($owner->anggotaProfile->formatted_tanggal_lahir)->toBe('12 Maret 2009');
    expect($owner->avatar_url)->not->toBeNull();
});

test('validasi profil menolak foto melebihi 2 MB, tanggal lahir masa depan, keahlian lebih dari 5, dan angkatan tidak valid', function () {
    Storage::fake('public');

    $owner = makeMemberWithProfile(['is_verified' => true, 'verified_at' => now()]);
    $angkatan = Angkatan::firstOrFail();

    $oversized = UploadedFile::fake()->image('besar.jpg')->size(2500);

    $this->actingAs($owner)
        ->post(route('profil.update-public', $owner->id), [
            'name' => 'Raka',
            'kelas' => 'XI RPL 1',
            'jurusan' => 'RPL',
            'jabatan' => 'Anggota',
            'tanggal_lahir' => now()->addDays(5)->format('Y-m-d'),
            'divisi' => 'Divisi Tidak Ada',
            'angkatan_id' => 9999,
            'keahlian' => 'Satu, Dua, Tiga, Empat, Lima, Enam',
            'foto' => $oversized,
        ])
        ->assertSessionHasErrors(['tanggal_lahir', 'divisi', 'angkatan_id', 'keahlian', 'foto']);

    $wrongMime = UploadedFile::fake()->create('dokumen.pdf', 100, 'application/pdf');

    $this->actingAs($owner)
        ->post(route('profil.update-public', $owner->id), [
            'name' => 'Raka',
            'kelas' => 'XI RPL 1',
            'jurusan' => 'RPL',
            'jabatan' => 'Anggota',
            'tanggal_lahir' => '2009-03-12',
            'divisi' => 'Pendidikan',
            'angkatan_id' => $angkatan->id,
            'keahlian' => 'Laravel, React',
            'foto' => $wrongMime,
        ])
        ->assertSessionHasErrors(['foto']);
});

test('admin dapat melakukan CRUD master angkatan dengan format Angkatan X (@Y)', function () {
    $admin = User::factory()->create([
        'role' => 'admin',
        'is_verified' => true,
        'verified_at' => now(),
    ]);

    Angkatan::firstOrCreate(
        ['angkatan_fktp' => 1],
        ['angkatan_sekolah' => 51, 'tahun' => 2026]
    );

    $this->actingAs($admin)
        ->post(route('admin.angkatan.store'), [
            'angkatan_fktp' => 2,
            'angkatan_sekolah' => 50,
            'tahun' => 2027,
            'tahun_kelulusan' => 2030,
        ])
        ->assertSessionHasErrors(['angkatan_sekolah']);

    $this->actingAs($admin)
        ->post(route('admin.angkatan.store'), [
            'angkatan_fktp' => 2,
            'angkatan_sekolah' => 52,
            'tahun' => 2027,
            'tahun_kelulusan' => 2030,
        ])
        ->assertRedirect();

    $angkatan2 = Angkatan::where('angkatan_fktp', 2)->firstOrFail();
    expect($angkatan2->label)->toBe('Angkatan 2 (@52)');
    expect($angkatan2->tahun_kelulusan)->toBe(2030);

    $this->actingAs($admin)
        ->post(route('admin.angkatan.update', $angkatan2->id), [
            'angkatan_fktp' => 2,
            'angkatan_sekolah' => 53,
            'tahun' => 2027,
            'tahun_kelulusan' => 2031,
        ])
        ->assertRedirect();

    expect($angkatan2->fresh()->label)->toBe('Angkatan 2 (@53)');
    expect($angkatan2->fresh()->tahun_kelulusan)->toBe(2031);

    $this->actingAs($admin)
        ->delete(route('admin.angkatan.destroy', $angkatan2->id))
        ->assertRedirect();

    expect(Angkatan::find($angkatan2->id))->toBeNull();
});

test('admin dapat melakukan CRUD master jurusan (3 atau 4 tahun)', function () {
    $admin = User::factory()->create([
        'role' => 'admin',
        'is_verified' => true,
        'verified_at' => now(),
    ]);

    $this->actingAs($admin)
        ->post(route('admin.jurusan.store'), [
            'kode' => 'DKV',
            'nama' => 'Desain Komunikasi Visual',
            'lama_studi' => 3,
        ])
        ->assertRedirect();

    $jurusan = Jurusan::where('kode', 'DKV')->firstOrFail();
    expect($jurusan->lama_studi)->toBe(3);

    $this->actingAs($admin)
        ->post(route('admin.jurusan.update', $jurusan->id), [
            'kode' => 'DKV',
            'nama' => 'Desain Komunikasi Visual Terapan',
            'lama_studi' => 4,
        ])
        ->assertRedirect();

    expect($jurusan->fresh()->lama_studi)->toBe(4);

    $this->actingAs($admin)
        ->delete(route('admin.jurusan.destroy', $jurusan->id))
        ->assertRedirect();

    expect(Jurusan::find($jurusan->id))->toBeNull();
});

test('user yang mengajukan verifikasi muncul di daftar verifikasi admin sedangkan yang tidak mengajukan tidak muncul', function () {
    $admin = User::factory()->create([
        'role' => 'admin',
        'is_verified' => true,
        'verified_at' => now(),
    ]);

    $requestingUser = User::factory()->create([
        'role' => 'user',
        'is_verified' => false,
    ]);

    $silentUser = User::factory()->create([
        'role' => 'user',
        'is_verified' => false,
    ]);

    $this->actingAs($requestingUser)
        ->post(route('verifikasi.request'))
        ->assertRedirect();

    expect($requestingUser->fresh()->verification_requested_at)->not->toBeNull();
    expect($silentUser->fresh()->verification_requested_at)->toBeNull();

    $response = $this->actingAs($admin)
        ->get(route('admin.dashboard'))
        ->assertOk();

    $pageProps = $response->viewData('page')['props'];
    $ids = collect($pageProps['usersForVerification'])->pluck('id')->all();

    expect($ids)->toContain($requestingUser->id);
    expect($ids)->not->toContain($silentUser->id);
});

test('tambah anggota dan impor anggota menggunakan angkatan_fktp, angkatan_sekolah min 51, jurusan, dan tahun_kelulusan', function () {
    $admin = User::factory()->create([
        'role' => 'admin',
        'is_verified' => true,
        'verified_at' => now(),
    ]);

    $this->actingAs($admin)
        ->post(route('dashboard.anggota.store'), [
            'name' => 'Siswa Uji Validasi',
            'angkatan_fktp' => 1,
            'angkatan_sekolah' => 50,
            'jurusan' => 'Rekayasa Perangkat Lunak (RPL)',
            'tahun_kelulusan' => 2029,
        ])
        ->assertSessionHasErrors(['angkatan_sekolah']);

    $this->actingAs($admin)
        ->post(route('dashboard.anggota.store'), [
            'name' => 'Nadia Kusuma',
            'email' => 'nadia@example.com',
            'angkatan_fktp' => 2,
            'angkatan_sekolah' => 52,
            'jurusan' => 'Sistem Informasi Jaringan dan Aplikasi (SIJA)',
            'tahun_kelulusan' => 2031,
            'password' => 'rahasia123',
        ])
        ->assertRedirect();

    $created = User::where('email', 'nadia@example.com')->with('anggotaProfile')->firstOrFail();
    expect($created->anggotaProfile->angkatan)->toBe('Angkatan 2 (@52)');
    expect($created->anggotaProfile->tahun_kelulusan)->toBe(2031);

    $csvContent = "Nama Lengkap;Email;No. WhatsApp;Angkatan FKTP;Angkatan Sekolah;Jurusan;Tahun Kelulusan;Password\n"
        ."Rendi Saputra;rendi@example.com;081234567801;1;51;Rekayasa Perangkat Lunak (RPL);2029;pass1234\n";

    $csvFile = UploadedFile::fake()->createWithContent('anggota.csv', $csvContent);

    $this->actingAs($admin)
        ->post(route('dashboard.anggota.import'), [
            'file' => $csvFile,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $imported = User::where('email', 'rendi@example.com')->with('anggotaProfile')->firstOrFail();
    expect($imported->anggotaProfile->angkatan)->toBe('Angkatan 1 (@51)');
    expect($imported->anggotaProfile->tahun_kelulusan)->toBe(2029);
});

test('pengurus yang belum diverifikasi tidak dapat melihat portofolio orang lain, hanya admin yang langsung berhak', function () {
    $owner = makeMemberWithProfile(['is_verified' => true, 'verified_at' => now()]);
    $pengurusUnverified = makeMemberWithProfile(['role' => 'pengurus', 'is_verified' => false]);
    $admin = User::factory()->create([
        'role' => 'admin',
        'is_verified' => false,
    ]);

    $this->actingAs($pengurusUnverified)
        ->get(route('profil.portofolio', $owner->id))
        ->assertForbidden()
        ->assertSee('Akunmu menunggu verifikasi');

    $this->actingAs($admin)
        ->get(route('profil.portofolio', $owner->id))
        ->assertOk();
});

test('mentor dapat mengunduh berkas dokumentasi kegiatan', function () {
    Storage::fake('public');

    $mentor = User::factory()->create(['role' => 'mentor']);
    $stored = Storage::disk('public')->putFile('dokumentasi', UploadedFile::fake()->image('kegiatan.jpg'));

    $dok = DokumentasiKegiatan::create([
        'uploader_id' => $mentor->id,
        'judul' => 'Foto Kumpul Rutin Sabtu',
        'tipe' => 'foto',
        'file_path' => '/storage/'.$stored,
        'is_public' => true,
    ]);

    $this->actingAs($mentor)
        ->get(route('dashboard.dokumentasi.download', $dok->id))
        ->assertOk()
        ->assertDownload('foto-kumpul-rutin-sabtu.jpg');
});

test('draft berita dan pengumuman internal terfilter sesuai target audiens role', function () {
    $admin = User::factory()->create(['role' => 'admin', 'is_verified' => true]);
    $pengurus = User::factory()->create(['role' => 'pengurus']);
    $anggota = User::factory()->create(['role' => 'anggota']);
    $mentor = User::factory()->create(['role' => 'mentor']);

    $kat = KategoriBerita::create([
        'nama' => 'Pengumuman',
        'slug' => 'pengumuman',
        'warna_badge' => '#1E3A8A',
    ]);

    // 1. Draft berita publik tidak boleh muncul di halaman publik
    $this->actingAs($admin)->post(route('dashboard.berita.store'), [
        'judul' => 'Draft Berita Rahasia',
        'kategori_id' => $kat->id,
        'ringkasan' => 'Ringkasan draft berita.',
        'konten' => 'Konten draft berita yang belum terbit.',
        'is_published' => false,
        'target_audiens' => 'publik',
    ])->assertRedirect();

    $draft = Berita::where('judul', 'Draft Berita Rahasia')->firstOrFail();
    expect($draft->is_published)->toBeFalse();

    $this->get(route('berita.show', $draft->slug))->assertNotFound();

    // Terbitkan via togglePublish
    $this->actingAs($admin)->post(route('dashboard.berita.publish', $draft->id))->assertRedirect();
    expect($draft->fresh()->is_published)->toBeTrue();
    $this->get(route('berita.show', $draft->slug))->assertOk();

    // 2. Pengumuman internal dengan 4 target audiens berbeda
    foreach (['internal_semua', 'pengurus', 'anggota_pengurus', 'pengurus_mentor'] as $target) {
        Berita::create([
            'penulis_id' => $admin->id,
            'kategori_id' => $kat->id,
            'judul' => "Info {$target}",
            'slug' => "info-{$target}",
            'ringkasan' => "Ringkasan {$target}",
            'konten' => "Konten {$target}",
            'gambar_utama' => 'https://example.com/a.jpg',
            'estimasi_baca' => '1 Menit',
            'is_published' => true,
            'published_at' => now(),
            'target_audiens' => $target,
        ]);
    }

    // Tidak boleh bocor ke halaman publik
    $this->get(route('berita.show', 'info-pengurus'))->assertNotFound();

    // Anggota hanya lihat internal_semua & anggota_pengurus
    $anggotaTitles = collect($this->actingAs($anggota)->get(route('dashboard.pengumuman'))->viewData('page')['props']['pengumumanList']['data'])->pluck('judul')->all();
    expect($anggotaTitles)->toContain('Info internal_semua', 'Info anggota_pengurus')
        ->not->toContain('Info pengurus', 'Info pengurus_mentor');

    // Mentor hanya lihat internal_semua & pengurus_mentor
    $mentorTitles = collect($this->actingAs($mentor)->get(route('dashboard.pengumuman'))->viewData('page')['props']['pengumumanList']['data'])->pluck('judul')->all();
    expect($mentorTitles)->toContain('Info internal_semua', 'Info pengurus_mentor')
        ->not->toContain('Info pengurus', 'Info anggota_pengurus');

    // Pengurus melihat keempat pengumuman internal
    $pengurusTitles = collect($this->actingAs($pengurus)->get(route('dashboard.pengumuman'))->viewData('page')['props']['pengumumanList']['data'])->pluck('judul')->all();
    expect($pengurusTitles)->toContain('Info internal_semua', 'Info pengurus', 'Info anggota_pengurus', 'Info pengurus_mentor');
});

test('mentor hanya boleh membuat pengumuman untuk pengurus saja', function () {
    $mentor = User::factory()->create(['role' => 'mentor']);
    $kat = KategoriBerita::create([
        'nama' => 'Pengumuman',
        'slug' => 'pengumuman-mentor',
        'warna_badge' => '#1E3A8A',
    ]);

    $this->actingAs($mentor)
        ->post(route('dashboard.berita.store'), [
            'judul' => 'Coba Publik',
            'kategori_id' => $kat->id,
            'ringkasan' => 'Ringkasan percobaan.',
            'konten' => 'Konten percobaan.',
            'target_audiens' => 'publik',
        ])
        ->assertForbidden();

    $this->actingAs($mentor)
        ->post(route('dashboard.berita.store'), [
            'judul' => 'Arahan Mentor Khusus Pengurus',
            'kategori_id' => $kat->id,
            'ringkasan' => 'Ringkasan arahan pengurus.',
            'konten' => 'Konten arahan khusus pengurus.',
            'target_audiens' => 'pengurus',
        ])
        ->assertRedirect();

    expect(Berita::where('judul', 'Arahan Mentor Khusus Pengurus')->where('target_audiens', 'pengurus')->exists())->toBeTrue();
});

test('mentor dapat mengunggah, mengedit, dan mengekspor materi tetapi ditolak saat menghapus materi', function () {
    Storage::fake('public');
    $mentor = User::factory()->create(['role' => 'mentor']);

    $pdf = UploadedFile::fake()->create('modul-iot.pdf', 200, 'application/pdf');

    $this->actingAs($mentor)
        ->post(route('dashboard.materi.store'), [
            'judul' => 'Modul Dasar IoT',
            'kategori' => 'Modul Praktikum',
            'deskripsi' => 'Panduan dasar mikrokontroler.',
            'berkas' => $pdf,
        ])
        ->assertRedirect();

    $materi = MateriKegiatan::where('judul', 'Modul Dasar IoT')->firstOrFail();

    $this->actingAs($mentor)
        ->post(route('dashboard.materi.update', $materi->id), [
            'judul' => 'Modul Dasar IoT Revisi',
            'kategori' => 'Modul Praktikum',
            'deskripsi' => 'Panduan revisi.',
        ])
        ->assertRedirect();

    expect($materi->fresh()->judul)->toBe('Modul Dasar IoT Revisi');

    $this->actingAs($mentor)
        ->get(route('dashboard.materi.export'))
        ->assertOk();

    $this->actingAs($mentor)
        ->delete(route('dashboard.materi.destroy', $materi->id))
        ->assertForbidden();
});

test('dokumentasi publik hanya menampilkan media dari berita publik yang diterbitkan', function () {
    $admin = User::factory()->create(['role' => 'admin', 'is_verified' => true]);
    $kat = KategoriBerita::create([
        'nama' => 'Liputan',
        'slug' => 'liputan',
        'warna_badge' => '#1E3A8A',
    ]);

    Berita::create([
        'penulis_id' => $admin->id,
        'kategori_id' => $kat->id,
        'judul' => 'Berita Terbit Publik',
        'slug' => 'berita-terbit-publik',
        'ringkasan' => 'Ringkasan liputan.',
        'konten' => 'Konten liputan.',
        'gambar_utama' => 'https://example.com/publik.jpg',
        'estimasi_baca' => '1 Menit',
        'is_published' => true,
        'published_at' => now(),
        'target_audiens' => 'publik',
    ]);

    Berita::create([
        'penulis_id' => $admin->id,
        'kategori_id' => $kat->id,
        'judul' => 'Pengumuman Internal Rahasia',
        'slug' => 'pengumuman-internal-rahasia',
        'ringkasan' => 'Ringkasan internal.',
        'konten' => 'Konten internal.',
        'gambar_utama' => 'https://example.com/rahasia.jpg',
        'estimasi_baca' => '1 Menit',
        'is_published' => true,
        'published_at' => now(),
        'target_audiens' => 'pengurus',
    ]);

    $response = $this->get(route('kegiatan.dokumentasi'))->assertOk();
    $titles = collect($response->viewData('page')['props']['dokumentasiList']['data'])->pluck('judul')->all();

    expect($titles)->toContain('Berita Terbit Publik')
        ->not->toContain('Pengumuman Internal Rahasia');
});

test('pemilik profil dapat menambah dan menghapus portofolio privat sementara pengguna lain ditolak', function () {
    Storage::fake('local');

    $owner = makeMemberWithProfile(['is_verified' => true, 'verified_at' => now()]);
    $other = makeMemberWithProfile(['is_verified' => true, 'verified_at' => now()]);

    $pdf = UploadedFile::fake()->create('portofolio-web.pdf', 1024, 'application/pdf');

    $this->actingAs($other)
        ->post(route('profil.portofolio.store', $owner->id), [
            'judul' => 'Tidak Sah',
            'deskripsi' => 'Deskripsi percobaan oleh pengguna lain.',
            'kategori' => 'Web',
            'file_portofolio' => $pdf,
        ])
        ->assertForbidden();

    $this->actingAs($owner)
        ->post(route('profil.portofolio.store', $owner->id), [
            'judul' => 'Portal Sekolah Berbasis Laravel',
            'deskripsi' => 'Aplikasi informasi ekstrakurikuler SMKN 1 Cimahi.',
            'kategori' => 'Web',
            'tautan_eksternal' => 'https://github.com/fktp/portal',
            'file_portofolio' => $pdf,
        ])
        ->assertRedirect();

    $portofolio = Portofolio::where('user_id', $owner->id)->firstOrFail();
    Storage::disk('local')->assertExists($portofolio->file_path);

    $this->actingAs($other)
        ->delete(route('portofolio.destroy', $portofolio->id))
        ->assertForbidden();

    $this->actingAs($owner)
        ->delete(route('portofolio.destroy', $portofolio->id))
        ->assertRedirect();

    expect(Portofolio::find($portofolio->id))->toBeNull();
});

test('validasi portofolio menolak berkas melebihi 5 MB atau format tidak diizinkan', function () {
    Storage::fake('local');

    $owner = makeMemberWithProfile(['is_verified' => true, 'verified_at' => now()]);

    $tooLarge = UploadedFile::fake()->create('besar.pdf', 6000, 'application/pdf');
    $wrongType = UploadedFile::fake()->create('script.zip', 100, 'application/zip');

    $this->actingAs($owner)
        ->post(route('profil.portofolio.store', $owner->id), [
            'judul' => 'File Terlalu Besar',
            'deskripsi' => 'Deskripsi karya dengan ukuran berkas melebihi batas.',
            'kategori' => 'Web',
            'file_portofolio' => $tooLarge,
        ])
        ->assertSessionHasErrors(['file_portofolio']);

    $this->actingAs($owner)
        ->post(route('profil.portofolio.store', $owner->id), [
            'judul' => 'Format Salah',
            'deskripsi' => 'Deskripsi karya dengan format berkas tidak valid.',
            'kategori' => 'Web',
            'file_portofolio' => $wrongType,
        ])
        ->assertSessionHasErrors(['file_portofolio']);
});

test('pendaftaran calon anggota menolak nomor hp atau email ganda', function () {
    $user = User::factory()->create(['role' => 'user']);
    $payload = [
        'nama_lengkap' => 'Siti Aisyah',
        'no_hp' => '081299998888',
        'email' => 'siti.aisyah@example.com',
        'kelas' => 'XI RPL 1',
        'jurusan' => 'Rekayasa Perangkat Lunak (RPL)',
        'alasan_gabung' => 'Ingin belajar pemrograman dan berkolaborasi bersama anggota FKTP SMKN 1 Cimahi.',
    ];

    $this->actingAs($user)->post(route('pendaftaran.store'), $payload)
        ->assertRedirect(route('pendaftaran.index'))
        ->assertSessionHas('success');

    $this->actingAs($user)->post(route('pendaftaran.store'), $payload)
        ->assertSessionHasErrors(['no_hp']);

    $this->actingAs($user)->post(route('pendaftaran.store'), array_merge($payload, [
        'no_hp' => '081277776666',
    ]))
        ->assertSessionHasErrors(['email']);
});
