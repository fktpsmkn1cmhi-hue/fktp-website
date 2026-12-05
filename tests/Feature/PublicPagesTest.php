<?php

use App\Enums\StatusPendaftaran;
use App\Models\Berita;
use App\Models\KategoriBerita;
use App\Models\User;
use Database\Seeders\KategoriSeeder;
use Database\Seeders\UserAndRoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed(UserAndRoleSeeder::class);
    $this->seed(KategoriSeeder::class);
});

test('halaman utama dapat diakses', function () {
    $response = $this->get(route('home'));
    $response->assertStatus(200);
});

test('halaman daftar berita dapat diakses', function () {
    $response = $this->get(route('berita.index'));
    $response->assertStatus(200);
});

test('halaman detail berita dapat diakses', function () {
    $admin = User::first();
    $kategori = KategoriBerita::first();

    $berita = Berita::create([
        'penulis_id' => $admin->id,
        'kategori_id' => $kategori->id,
        'judul' => 'Uji Coba Berita FKTP',
        'slug' => 'uji-coba-berita-fktp',
        'ringkasan' => 'Ringkasan berita uji coba',
        'konten' => 'Konten lengkap berita uji coba untuk pengujian sistem.',
        'gambar_utama' => 'https://example.com/image.jpg',
        'estimasi_baca' => '3 menit',
        'jumlah_pembaca' => 10,
        'is_featured' => true,
        'is_published' => true,
        'published_at' => now(),
    ]);

    $response = $this->get(route('berita.show', $berita->slug));
    $response->assertStatus(200);
});

test('semua submenu kegiatan dapat diakses secara publik', function () {
    $submenus = [
        'kegiatan.index',
        'kegiatan.kumpul-rutin',
        'kegiatan.event-khusus',
        'kegiatan.dokumentasi',
    ];

    foreach ($submenus as $route) {
        $response = $this->get(route($route));
        $response->assertStatus(200);
    }
});

test('halaman pendaftaran dapat dibuka tamu tetapi mengirim pendaftaran mewajibkan login', function () {
    $this->get(route('pendaftaran.index'))->assertStatus(200);

    $this->post(route('pendaftaran.store'), [
        'nama_lengkap' => 'Tamu',
    ])->assertRedirect(route('login'));
});

test('user login dapat mendaftar anggota dengan nomor hp, email, dan jurusan serta berstatus menunggu konfirmasi', function () {
    $user = User::first();
    $data = [
        'nama_lengkap' => 'Ahmad Santoso',
        'no_hp' => '081234567890',
        'email' => 'ahmad@example.com',
        'angkatan_sekolah' => 51,
        'jurusan' => 'Rekayasa Perangkat Lunak (RPL)',
        'alasan_gabung' => 'Ingin mengembangkan bakat kepemimpinan dan minat teknologi di FKTP.',
    ];

    $response = $this->actingAs($user)->post(route('pendaftaran.store'), $data);

    $response->assertRedirect(route('pendaftaran.index'));
    $response->assertSessionHas('success');

    $this->assertDatabaseHas('pendaftaran_calon_anggota', [
        'nama_lengkap' => 'Ahmad Santoso',
        'no_hp' => '081234567890',
        'email' => 'ahmad@example.com',
        'status' => StatusPendaftaran::MenungguKonfirmasi->value,
    ]);
});

test('halaman tentang dan kontak dapat diakses', function () {
    $this->get(route('tentang'))->assertStatus(200);
    $this->get(route('kontak'))->assertStatus(200);
});

test('pengunjung wajib login untuk mengirim pesan melalui form kontak dan sukses saat login', function () {
    $payload = [
        'nama' => 'Budi Pratama',
        'email' => 'budi.pratama@gmail.com',
        'subjek' => 'Pertanyaan Kerjasama Ekstrakurikuler',
        'pesan' => 'Halo pengurus FKTP SMKN 1 Cimahi, kami ingin berdiskusi mengenai proyek kolaborasi robotika antar sekolah.',
    ];

    $this->post(route('kontak.store'), $payload)->assertRedirect(route('login'));

    $user = User::first();
    $response = $this->actingAs($user)->post(route('kontak.store'), $payload);

    $response->assertRedirect();
    $response->assertSessionHas('success');
});

test('form kontak memvalidasi data masukan yang kosong atau tidak valid', function () {
    $user = User::first();
    $response = $this->actingAs($user)->post(route('kontak.store'), [
        'nama' => '',
        'email' => 'bukan-email',
        'subjek' => '',
        'pesan' => 'pendek',
    ]);

    $response->assertSessionHasErrors(['nama', 'email', 'subjek']);
});
