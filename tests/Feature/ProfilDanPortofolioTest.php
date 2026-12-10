<?php

use App\Enums\Role;
use App\Enums\StatusKegiatan;
use App\Models\AnggotaProfile;
use App\Models\Angkatan;
use App\Models\Berita;
use App\Models\DokumentasiKegiatan;
use App\Models\Jurusan;
use App\Models\KategoriBerita;
use App\Models\KategoriKegiatan;
use App\Models\Kegiatan;
use App\Models\MateriKegiatan;
use App\Models\Portofolio;
use App\Models\PortofolioAccessLog;
use App\Models\ProfileChangeRequest;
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

test('halaman profil dan portofolio wajib login dan dapat diakses oleh semua akun yang sudah login tanpa verifikasi admin', function () {
    $member = makeMemberWithProfile();
    $unverified = makeMemberWithProfile(['is_verified' => false]);
    $verified = makeMemberWithProfile(['is_verified' => true, 'verified_at' => now()]);
    $admin = User::factory()->create(['role' => Role::Admin]);

    // Tamu diarahkan ke login dengan pesan wajib login
    $this->get(route('profil.show', $member->id))
        ->assertRedirect(route('login'))
        ->assertSessionHas('error', 'Masuk dulu untuk melihat profil');

    $this->get(route('profil.portofolio', $member->id))
        ->assertRedirect(route('login'))
        ->assertSessionHas('error', 'Masuk dulu untuk melihat profil');

    // Semua akun yang sudah login (termasuk belum terverifikasi), pemilik, dan admin diizinkan
    $this->actingAs($unverified)->get(route('profil.show', $member->id))->assertOk();
    $this->actingAs($unverified)->get(route('profil.portofolio', $member->id))->assertOk();
    $this->actingAs($member)->get(route('profil.show', $member->id))->assertOk();
    $this->actingAs($verified)->get(route('profil.show', $member->id))->assertOk();
    $this->actingAs($admin)->get(route('profil.show', $member->id))->assertOk();
});

test('portofolio diunggah otomatis diberi watermark server, diakses via token berumur pendek, dicatat log, dan header anti-indeks', function () {
    Storage::fake('local');

    $owner = makeMemberWithProfile(['is_verified' => false]);
    $viewer = makeMemberWithProfile(['is_verified' => false]);
    $otherUser = makeMemberWithProfile(['is_verified' => false]);

    $img = UploadedFile::fake()->image('karya-ui.png', 600, 400);

    $this->actingAs($owner)
        ->post(route('profil.portofolio.store', $owner->id), [
            'judul' => 'Desain Antarmuka FKTP',
            'deskripsi' => 'Prototipe desain sistem informasi ekstrakurikuler.',
            'kategori' => 'UI/UX',
            'file_portofolio' => $img,
        ])
        ->assertRedirect();

    $portofolio = Portofolio::where('user_id', $owner->id)->firstOrFail();
    expect($portofolio->watermark_status)->toBe('ready');
    expect($portofolio->watermark_paths)->toBeArray()->not->toBeEmpty();
    Storage::disk('local')->assertExists($portofolio->original_file_path);
    Storage::disk('local')->assertExists($portofolio->watermark_paths[0]);

    // Buka halaman portofolio sebagai viewer untuk mendapatkan token berumur pendek
    $resp = $this->actingAs($viewer)
        ->get(route('profil.portofolio', $owner->id))
        ->assertOk();

    $pageUrl = $resp->viewData('page')['props']['portofolios'][0]['pages'][0]['url'] ?? null;
    expect($pageUrl)->not->toBeNull();

    // Akses tanpa token ditolak 403
    $this->actingAs($viewer)
        ->get(route('portofolio.page', ['portofolio' => $portofolio->id, 'page' => 1]))
        ->assertForbidden();

    // Akses dengan token milik viewer di sesi yang sama berhasil dengan header anti-indeks & tercatat di log
    $sessionCookie = $resp->getCookie(config('session.cookie'));
    $cookieHeader = $sessionCookie ? [$sessionCookie->getName() => $sessionCookie->getValue()] : [];

    $imgResp = $this->actingAs($viewer)
        ->withCookies($cookieHeader)
        ->get($pageUrl)
        ->assertOk()
        ->assertHeader('Content-Type', 'image/png')
        ->assertHeader('X-Robots-Tag', 'noimageindex, noindex')
        ->assertHeader('X-Content-Type-Options', 'nosniff');

    expect($imgResp->headers->get('Cache-Control'))->toContain('no-store');
    expect(PortofolioAccessLog::where('portofolio_id', $portofolio->id)->where('user_id', $viewer->id)->exists())->toBeTrue();

    // Token milik viewer tidak bisa dipakai akun lain
    $this->actingAs($otherUser)
        ->withCookies($cookieHeader)
        ->get($pageUrl)
        ->assertForbidden();
});

test('email kontak dan tanggal lahir menghormati saklar privasi pemilik dan hanya bisa diakses setelah login', function () {
    $owner = makeMemberWithProfile([], [
        'email_kontak' => 'kontak.karya@example.com',
        'tampilkan_email' => true,
        'tampilkan_tanggal_lahir' => true,
    ]);
    $viewer = makeMemberWithProfile();

    // Tamu tidak boleh akses endpoint email kontak
    $this->get(route('profil.kontak-email', $owner->id))
        ->assertRedirect(route('login'));

    // Akun login boleh ambil email kontak saat saklar aktif
    $this->actingAs($viewer)
        ->getJson(route('profil.kontak-email', $owner->id))
        ->assertOk()
        ->assertJson(['email' => 'kontak.karya@example.com']);

    // Saat saklar email dan tanggal lahir dimatikan, data tidak tampil dan tidak terkirim ke viewer
    $owner->anggotaProfile->update([
        'tampilkan_email' => false,
        'tampilkan_tanggal_lahir' => false,
    ]);

    $this->actingAs($viewer)
        ->getJson(route('profil.kontak-email', $owner->id))
        ->assertNotFound();

    $this->actingAs($viewer)
        ->get(route('profil.show', $owner->id))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('profil.tanggal_lahir_label', null)
            ->where('profil.email_kontak', null)
            ->where('profil.has_email_kontak', false)
        );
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
    $admin = User::factory()->create(['role' => Role::Admin]);

    // Pemilik non-admin mengajukan perubahan profil (menunggu persetujuan admin, jabatan/divisi tidak ikut berubah)
    $this->actingAs($owner)
        ->post(route('profil.update-public', $owner->id), [
            'name' => 'Raka Pratama',
            'no_hp' => '081234567891',
            'kelas' => 'B',
            'jurusan' => 'Rekayasa Perangkat Lunak (RPL)',
            'tanggal_lahir' => '2009-03-12',
            'keahlian' => 'UI/UX, React, Tailwind',
            'foto' => $avatar,
        ])
        ->assertRedirect();

    $req = ProfileChangeRequest::where('user_id', $owner->id)->where('status', 'pending')->firstOrFail();

    // Setelah disetujui admin, perubahan langsung tampil di web
    $this->actingAs($admin)
        ->post(route('admin.change-requests.approve', $req->id))
        ->assertRedirect();

    $owner->refresh();
    expect($owner->name)->toBe('Raka Pratama');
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

    // Tanpa alasan ditolak
    $this->actingAs($requestingUser)
        ->post(route('verifikasi.request'), ['alasan' => ''])
        ->assertSessionHasErrors(['alasan']);

    // Dengan alasan valid diterima dan tampil di dashboard admin
    $this->actingAs($requestingUser)
        ->post(route('verifikasi.request'), [
            'alasan' => 'Saya dari mitra industri ingin meninjau portofolio siswa untuk program magang.',
        ])
        ->assertRedirect();

    expect($requestingUser->fresh()->verification_requested_at)->not->toBeNull();
    expect($requestingUser->fresh()->verification_reason)->toBe('Saya dari mitra industri ingin meninjau portofolio siswa untuk program magang.');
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

test('semua akun yang sudah login termasuk pengurus belum diverifikasi dapat melihat portofolio ber-watermark', function () {
    $owner = makeMemberWithProfile(['is_verified' => true, 'verified_at' => now()]);
    $pengurusUnverified = makeMemberWithProfile(['role' => 'pengurus', 'is_verified' => false]);
    $admin = User::factory()->create([
        'role' => 'admin',
        'is_verified' => false,
    ]);

    $this->actingAs($pengurusUnverified)
        ->get(route('profil.portofolio', $owner->id))
        ->assertOk();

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

    // Non-admin hapus portofolio mengajukan izin dulu ke Admin
    expect(Portofolio::find($portofolio->id))->not->toBeNull();
    $delReq = ProfileChangeRequest::where('user_id', $owner->id)
        ->where('target_type', 'portofolio')
        ->where('action', 'delete')
        ->firstOrFail();

    $admin = User::factory()->create(['role' => Role::Admin]);
    $this->actingAs($admin)
        ->post(route('admin.change-requests.approve', $delReq->id))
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
        'angkatan_sekolah' => 51,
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

test('katalog anggota tidak mengirim data profil lengkap ke tamu dan hanya menampilkan anggota selesai onboarding', function () {
    $completed = makeMemberWithProfile([], [
        'onboarding_completed' => true,
        'email_kontak' => 'rahasia@example.com',
        'tampilkan_email' => true,
    ]);
    $incomplete = makeMemberWithProfile([], ['onboarding_completed' => false]);

    // Tamu hanya menerima info dasar (tanpa kelas, jurusan, tanggal lahir, keahlian, atau alamat email)
    $this->get(route('anggota.katalog'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Public/Anggota/Index')
            ->has('members.data', 1)
            ->where('members.data.0.id', $completed->id)
            ->where('members.data.0.requires_login', true)
            ->where('members.data.0.has_email_kontak', true)
            ->missing('members.data.0.kelas')
            ->missing('members.data.0.jurusan')
            ->missing('members.data.0.tanggal_lahir_label')
            ->missing('members.data.0.keahlian_list')
            ->missing('members.data.0.email_kontak')
        );

    // Akun login menerima data popup (termasuk tanggal lahir bila diizinkan pemilik)
    $viewer = makeMemberWithProfile([], ['onboarding_completed' => false]);
    $this->actingAs($viewer)
        ->get(route('anggota.katalog'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('members.data.0.tanggal_lahir_label', '12 Maret 2009')
            ->where('members.data.0.requires_login', false)
        );
});

test('onboarding wajib memvalidasi minimal 3 keahlian, mendukung upload foto, dan mengaktifkan profil di katalog', function () {
    Storage::fake('public');
    $member = makeMemberWithProfile([], ['onboarding_completed' => false, 'keahlian' => '']);

    // Kurang dari 3 keahlian ditolak
    $this->actingAs($member)
        ->post(route('onboarding.complete'), [
            'tanggal_lahir' => '2009-05-10',
            'kelas' => 'C',
            'keahlian' => 'Laravel, React',
        ])
        ->assertSessionHasErrors(['keahlian']);

    $foto = UploadedFile::fake()->image('profil-baru.jpg', 400, 500)->size(300);

    // Minimal 3 keahlian + foto diterima
    $this->actingAs($member)
        ->post(route('onboarding.complete'), [
            'tanggal_lahir' => '2009-05-10',
            'kelas' => 'C',
            'keahlian' => 'Laravel, React, TypeScript',
            'foto' => $foto,
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $member->refresh()->load('anggotaProfile');
    expect($member->anggotaProfile->onboarding_completed)->toBeTrue();
    expect($member->avatar_url)->not->toBeNull();
});

test('jabatan koordinator angkatan (koang) hanya bisa diberikan admin untuk divisi inti angkatan 1 (@51)', function () {
    $admin = User::factory()->create(['role' => Role::Admin]);

    // Ditolak untuk Angkatan @52
    $this->actingAs($admin)
        ->post(route('dashboard.pengurus.store'), [
            'name' => 'Bukan Koang',
            'email' => 'bukan.koang@fktp.sch.id',
            'divisi' => 'Inti',
            'jabatan' => 'Koordinator Angkatan (Koang)',
            'jurusan' => 'Rekayasa Perangkat Lunak (RPL)',
            'angkatan_sekolah' => 52,
        ])
        ->assertSessionHasErrors(['jabatan']);

    // Diterima untuk Inti Angkatan 1 (@51)
    $this->actingAs($admin)
        ->post(route('dashboard.pengurus.store'), [
            'name' => 'Koordinator Angkatan 1',
            'email' => 'koang@fktp.sch.id',
            'divisi' => 'Inti',
            'jabatan' => 'Koordinator Angkatan (Koang)',
            'jurusan' => 'Rekayasa Perangkat Lunak (RPL)',
            'angkatan_sekolah' => 51,
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $koang = User::where('email', 'koang@fktp.sch.id')->firstOrFail();
    expect($koang->anggotaProfile->jabatan)->toBe('Koordinator Angkatan (Koang)');
    expect($koang->anggotaProfile->angkatan_fktp)->toBe(1);
    expect($koang->anggotaProfile->angkatan_sekolah)->toBe(51);
});

test('dokumentasi dan kumpul rutin terfilter sejak tanggal masuk untuk anggota dan pengurus, sedangkan materi lama tetap terlihat', function () {
    $admin = User::factory()->create(['role' => Role::Admin, 'created_at' => now()->subDays(30)]);
    $mentor = User::factory()->create(['role' => Role::Mentor, 'created_at' => now()->subDays(1)]);
    $anggota = makeMemberWithProfile(['role' => Role::Anggota, 'created_at' => now()->subDays(2)]);
    $pengurus = makeMemberWithProfile(['role' => Role::Pengurus, 'created_at' => now()->subDays(2)]);

    $kat = KategoriKegiatan::create([
        'nama' => 'Kumpul Rutin',
        'slug' => 'kumpul-rutin-uji',
    ]);

    $dokLama = DokumentasiKegiatan::create([
        'uploader_id' => $admin->id,
        'judul' => 'Dokumentasi Lama Sebelum Masuk',
        'tipe' => 'foto',
        'file_path' => '/storage/dokumentasi/lama.jpg',
        'is_public' => true,
    ]);
    $dokLama->forceFill(['created_at' => now()->subDays(10)])->save();

    $dokBaru = DokumentasiKegiatan::create([
        'uploader_id' => $admin->id,
        'judul' => 'Dokumentasi Baru Setelah Masuk',
        'tipe' => 'foto',
        'file_path' => '/storage/dokumentasi/baru.jpg',
        'is_public' => true,
    ]);
    $dokBaru->forceFill(['created_at' => now()->subDay()])->save();

    $kumpulLama = Kegiatan::create([
        'nama_kegiatan' => 'Kumpul Rutin Lama',
        'slug' => 'kumpul-rutin-lama',
        'kategori_id' => $kat->id,
        'deskripsi' => 'Pertemuan lama sebelum bergabung.',
        'lokasi' => 'Lab SIJA',
        'tipe_lokasi' => 'offline',
        'tanggal_mulai' => now()->subDays(10)->toDateString(),
        'waktu_mulai' => '15:00',
        'waktu_selesai' => '17:00',
        'is_public' => true,
        'status' => StatusKegiatan::Selesai,
    ]);
    $kumpulLama->forceFill(['created_at' => now()->subDays(10)])->save();

    $kumpulBaru = Kegiatan::create([
        'nama_kegiatan' => 'Kumpul Rutin Baru',
        'slug' => 'kumpul-rutin-baru',
        'kategori_id' => $kat->id,
        'deskripsi' => 'Pertemuan baru setelah bergabung.',
        'lokasi' => 'Lab SIJA',
        'tipe_lokasi' => 'offline',
        'tanggal_mulai' => now()->addDays(2)->toDateString(),
        'waktu_mulai' => '15:00',
        'waktu_selesai' => '17:00',
        'is_public' => true,
        'status' => StatusKegiatan::Direncanakan,
    ]);
    $kumpulBaru->forceFill(['created_at' => now()->subDay()])->save();

    $materiLama = MateriKegiatan::create([
        'uploader_id' => $admin->id,
        'judul' => 'Draft Materi Lama',
        'slug' => 'draft-materi-lama',
        'kategori' => 'Modul Praktikum',
        'deskripsi' => 'Draft lama yang tetap bisa dilihat pengurus.',
        'file_path' => '/storage/materi/lama.pdf',
    ]);
    $materiLama->forceFill(['created_at' => now()->subDays(10)])->save();

    // Anggota & Pengurus hanya melihat dokumentasi & kumpul rutin sejak tanggal masuk
    foreach ([$anggota, $pengurus] as $member) {
        $dokTitles = collect($this->actingAs($member)->get(route('dashboard.dokumentasi'))->viewData('page')['props']['dokumentasiList']['data'])->pluck('judul')->all();
        expect($dokTitles)->toContain('Dokumentasi Baru Setelah Masuk')
            ->not->toContain('Dokumentasi Lama Sebelum Masuk');

        $kumpulTitles = collect($this->actingAs($member)->get(route('dashboard.kumpul-rutin'))->viewData('page')['props']['kumpulRutinList'])->pluck('nama_kegiatan')->all();
        expect($kumpulTitles)->toContain('Kumpul Rutin Baru')
            ->not->toContain('Kumpul Rutin Lama');
    }

    // Pengurus tetap bisa melihat draft materi lama
    $materiProp = $this->actingAs($pengurus)->get(route('dashboard.materi'))->viewData('page')['props']['materiList'];
    $materiTitles = collect($materiProp['data'] ?? $materiProp)->pluck('judul')->all();
    expect($materiTitles)->toContain('Draft Materi Lama');

    // Mentor & Admin tetap melihat dokumentasi & kumpul rutin lama
    foreach ([$mentor, $admin] as $privileged) {
        $dokTitles = collect($this->actingAs($privileged)->get(route('dashboard.dokumentasi'))->viewData('page')['props']['dokumentasiList']['data'])->pluck('judul')->all();
        expect($dokTitles)->toContain('Dokumentasi Lama Sebelum Masuk', 'Dokumentasi Baru Setelah Masuk');
    }
});

test('mentor dapat memperbarui profil dan foto sendiri serta tampil di halaman publik mentor', function () {
    Storage::fake('public');

    $mentor = User::factory()->create([
        'name' => 'Pak Hendra',
        'role' => Role::Mentor,
    ]);

    $foto = UploadedFile::fake()->image('mentor-hendra.jpg', 400, 500)->size(400);

    $this->actingAs($mentor)
        ->post(route('mentor.profil.update'), [
            'name' => 'Hendra Wijaya, S.Kom.',
            'no_hp' => '081234560000',
            'jabatan' => 'Pembina Utama',
            'bio' => 'Pembina dan mentor bidang jaringan serta cloud computing.',
            'keahlian' => 'Networking, Cloud, Cybersecurity',
            'foto' => $foto,
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $mentor->refresh()->load('anggotaProfile');
    expect($mentor->name)->toBe('Hendra Wijaya, S.Kom.');
    expect($mentor->avatar_url)->not->toBeNull();
    expect($mentor->anggotaProfile->jabatan)->toBe('Pembina Utama');

    // Halaman publik /mentor dapat diakses tamu dan hanya membawa profil singkat
    $response = $this->get(route('mentor.publik'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Public/Mentor/Index')
            ->has('mentors', 1)
            ->where('mentors.0.name', 'Hendra Wijaya, S.Kom.')
            ->where('mentors.0.jabatan', 'Pembina Utama')
        );

    $mentorData = $response->viewData('page')['props']['mentors'][0];
    expect($mentorData)->not->toHaveKey('tanggal_lahir');
    expect($mentorData)->not->toHaveKey('portofolios');
});

test('pencarian cepat publik tidak membocorkan data privat anggota, berita internal, atau draft', function () {
    $admin = User::factory()->create(['role' => Role::Admin]);
    $publicMember = makeMemberWithProfile(
        ['name' => 'Rizky Teknologi', 'email' => 'rizky.rahasia@example.com', 'no_hp' => '081234560999'],
        ['onboarding_completed' => true, 'tanggal_lahir' => '2009-07-07', 'keahlian' => 'Laravel, Robotika, IoT'],
    );
    makeMemberWithProfile(
        ['name' => 'Rizky Belum Lengkap'],
        ['onboarding_completed' => false],
    );

    $kat = KategoriBerita::create([
        'nama' => 'Teknologi',
        'slug' => 'teknologi-uji',
        'warna_badge' => '#1E3A8A',
    ]);

    Berita::create([
        'penulis_id' => $admin->id,
        'kategori_id' => $kat->id,
        'judul' => 'Rizky Juara Robotika',
        'slug' => 'rizky-juara-robotika',
        'ringkasan' => 'Berita publik terbit.',
        'konten' => 'Konten berita publik.',
        'gambar_utama' => 'https://example.com/pub.jpg',
        'estimasi_baca' => '2 Menit',
        'is_published' => true,
        'published_at' => now(),
        'target_audiens' => 'publik',
    ]);

    Berita::create([
        'penulis_id' => $admin->id,
        'kategori_id' => $kat->id,
        'judul' => 'Rizky Internal Rahasia',
        'slug' => 'rizky-internal-rahasia',
        'ringkasan' => 'Pengumuman khusus pengurus.',
        'konten' => 'Konten internal.',
        'gambar_utama' => 'https://example.com/int.jpg',
        'estimasi_baca' => '1 Menit',
        'is_published' => true,
        'published_at' => now(),
        'target_audiens' => 'pengurus',
    ]);

    $response = $this->getJson(route('pencarian.cepat', ['q' => 'Rizky']))
        ->assertOk();

    $data = $response->json();

    expect(collect($data['anggota'])->pluck('name')->all())
        ->toContain($publicMember->name)
        ->not->toContain('Rizky Belum Lengkap');

    expect($data['anggota'][0])->not->toHaveKey('tanggal_lahir');
    expect($data['anggota'][0])->not->toHaveKey('email');
    expect($data['anggota'][0])->not->toHaveKey('no_hp');

    expect(collect($data['berita'])->pluck('judul')->all())
        ->toContain('Rizky Juara Robotika')
        ->not->toContain('Rizky Internal Rahasia');
});

test('pengurus lengser dan admin dapat mengunggah portofolio gambar atau tautan, sementara format video ditolak', function () {
    Storage::fake('local');

    $demisioner = makeMemberWithProfile(['role' => Role::Pengurus], ['status' => 'lengser']);
    $admin = User::factory()->create(['role' => Role::Admin]);

    $videoFile = UploadedFile::fake()->create('demo-proyek.mp4', 1024, 'video/mp4');

    // Format video ditolak (hanya gambar/PDF)
    $this->actingAs($demisioner)
        ->post(route('profil.portofolio.store', $demisioner->id), [
            'judul' => 'Video Tidak Didukung',
            'deskripsi' => 'Video demo proyek ditolak karena hanya menerima PDF/JPG/PNG/WEBP.',
            'kategori' => 'Video Demo',
            'file_portofolio' => $videoFile,
        ])
        ->assertSessionHasErrors(['file_portofolio']);

    // Pengurus lengser mengunggah gambar berhasil dan otomatis diberi watermark
    $imageFile = UploadedFile::fake()->image('robot-line-follower.jpg', 800, 600);
    $this->actingAs($demisioner)
        ->post(route('profil.portofolio.store', $demisioner->id), [
            'judul' => 'Demo Robot Line Follower',
            'deskripsi' => 'Dokumentasi proyek robot line follower untuk lomba tingkat provinsi.',
            'kategori' => 'Robotika',
            'file_portofolio' => $imageFile,
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    // Admin membantu upload portofolio berbasis tautan untuk anggota/pengurus lain berhasil
    $this->actingAs($admin)
        ->post(route('profil.portofolio.store', $demisioner->id), [
            'judul' => 'Repositori GitHub FKTP',
            'deskripsi' => 'Portofolio proyek web yang dibantu unggah oleh Admin.',
            'kategori' => 'Web',
            'tautan_eksternal' => 'https://github.com/fktp/demo',
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    expect(Portofolio::where('user_id', $demisioner->id)->count())->toBe(2);
});
