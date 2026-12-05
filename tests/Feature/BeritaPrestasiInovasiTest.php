<?php

use App\Models\Berita;
use App\Models\KategoriBerita;
use App\Models\User;
use Database\Seeders\KategoriSeeder;
use Database\Seeders\UserAndRoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed(UserAndRoleSeeder::class);
    $this->seed(KategoriSeeder::class);
});

test('halaman utama menampilkan statistik dinamis tropi, proyek karya, dan anggota tanpa jam latihan', function () {
    $admin = User::where('role', 'admin')->first();
    $kategoriPrestasi = KategoriBerita::firstOrCreate(
        ['slug' => 'prestasi-dan-juara'],
        ['nama' => 'Prestasi & Juara', 'warna_badge' => 'emerald']
    );
    $kategoriInovasi = KategoriBerita::firstOrCreate(
        ['slug' => 'karya-dan-inovasi'],
        ['nama' => 'Karya & Inovasi', 'warna_badge' => 'purple']
    );

    // Berita Prestasi 1 (dengan tipe_prestasi piala)
    Berita::create([
        'penulis_id' => $admin->id,
        'kategori_id' => $kategoriPrestasi->id,
        'judul' => 'Juara 1 LKS Nasional',
        'slug' => 'juara-1-lks-nasional',
        'ringkasan' => 'Tim meraih piala emas.',
        'konten' => 'Detail kejuaraan.',
        'gambar_utama' => 'https://example.com/piala.jpg',
        'estimasi_baca' => '2 Menit Baca',
        'jumlah_pembaca' => 50,
        'is_featured' => true,
        'is_published' => true,
        'published_at' => now(),
        'tipe_prestasi' => 'piala',
        'rincian_prestasi' => 'Juara 1 LKS Web Tech 2025',
        'hashtags' => '#prestasi #juara',
    ]);

    // Berita Inovasi
    Berita::create([
        'penulis_id' => $admin->id,
        'kategori_id' => $kategoriInovasi->id,
        'judul' => 'Inovasi Smart Farming IoT',
        'slug' => 'inovasi-smart-farming-iot',
        'ringkasan' => 'Proyek karya siswa untuk pertanian cerdas.',
        'konten' => 'Detail inovasi.',
        'gambar_utama' => 'https://example.com/iot.jpg',
        'estimasi_baca' => '3 Menit Baca',
        'jumlah_pembaca' => 30,
        'is_featured' => false,
        'is_published' => true,
        'published_at' => now(),
        'hashtags' => '#inovasi #iot #karya',
    ]);

    $response = $this->get(route('home'));
    $response->assertStatus(200);

    $response->assertInertia(fn (Assert $page) => $page
        ->component('Public/Home')
        ->has('stats', fn (Assert $stats) => $stats
            ->where('totalTropi', '1 Tropi')
            ->where('totalProyek', '1 Karya')
            ->has('totalAnggota')
            ->missing('jamLatihan')
        )
    );
});

test('admin dapat menyimpan berita baru dengan tipe prestasi medali dan hashtags', function () {
    $admin = User::where('role', 'admin')->first();
    $kategori = KategoriBerita::firstOrCreate(
        ['slug' => 'prestasi-dan-juara'],
        ['nama' => 'Prestasi & Juara', 'warna_badge' => 'emerald']
    );

    $data = [
        'judul' => 'Perolehan Medali Emas Olimpiade Sains',
        'kategori_id' => $kategori->id,
        'ringkasan' => 'Siswa berprestasi merebut medali emas tingkat provinsi.',
        'konten' => 'Berita lengkap perolehan medali emas dalam kompetisi olimpiade sains.',
        'gambar_url' => 'https://example.com/medali.jpg',
        'is_published' => true,
        'is_featured' => false,
        'tipe_prestasi' => 'medali',
        'rincian_prestasi' => 'Medali Emas Olimpiade Sains 2025',
        'hashtags' => 'sains, medali, olimpiade',
    ];

    $response = $this->actingAs($admin)->post(route('dashboard.berita.store'), $data);
    $response->assertRedirect();
    $response->assertSessionHas('success');

    $this->assertDatabaseHas('berita', [
        'judul' => 'Perolehan Medali Emas Olimpiade Sains',
        'tipe_prestasi' => 'medali',
        'rincian_prestasi' => 'Medali Emas Olimpiade Sains 2025',
        'hashtags' => 'sains, medali, olimpiade',
    ]);
});

test('admin dapat mengupdate berita dengan tipe prestasi sertifikat dan hashtags', function () {
    $admin = User::where('role', 'admin')->first();
    $kategori = KategoriBerita::first();

    $berita = Berita::create([
        'penulis_id' => $admin->id,
        'kategori_id' => $kategori->id,
        'judul' => 'Publikasi Berita Awal',
        'slug' => 'publikasi-berita-awal',
        'ringkasan' => 'Ringkasan awal berita',
        'konten' => 'Konten awal berita',
        'gambar_utama' => 'https://example.com/initial.jpg',
        'estimasi_baca' => '2 Menit Baca',
        'jumlah_pembaca' => 10,
        'is_featured' => false,
        'is_published' => true,
        'published_at' => now(),
    ]);

    $updateData = [
        'judul' => 'Publikasi Berita Diperbarui Piagam',
        'kategori_id' => $kategori->id,
        'ringkasan' => 'Ringkasan diperbarui dengan sertifikat',
        'konten' => 'Konten diperbarui secara lengkap dengan sertifikat apresiasi.',
        'gambar_url' => 'https://example.com/initial.jpg',
        'is_published' => true,
        'is_featured' => true,
        'tipe_prestasi' => 'sertifikat',
        'rincian_prestasi' => 'Sertifikat Finalis Inovasi Digital',
        'hashtags' => '#inovasidigital #sertifikat',
    ];

    $response = $this->actingAs($admin)->post(route('dashboard.berita.update', $berita->id), $updateData);
    $response->assertRedirect();
    $response->assertSessionHas('success');

    $this->assertDatabaseHas('berita', [
        'id' => $berita->id,
        'judul' => 'Publikasi Berita Diperbarui Piagam',
        'tipe_prestasi' => 'sertifikat',
        'rincian_prestasi' => 'Sertifikat Finalis Inovasi Digital',
        'hashtags' => '#inovasidigital #sertifikat',
    ]);
});

test('pencarian dan filter berita publik mendukung hashtag', function () {
    $admin = User::where('role', 'admin')->first();
    $kategori = KategoriBerita::first();

    Berita::create([
        'penulis_id' => $admin->id,
        'kategori_id' => $kategori->id,
        'judul' => 'Proyek Robotika Pengantar Obat',
        'slug' => 'proyek-robotika-pengantar-obat',
        'ringkasan' => 'Robotika medis inovatif ciptaan siswa FKTP.',
        'konten' => 'Konten lengkap riset robotika.',
        'gambar_utama' => 'https://example.com/robot.jpg',
        'estimasi_baca' => '3 Menit Baca',
        'jumlah_pembaca' => 25,
        'is_featured' => false,
        'is_published' => true,
        'published_at' => now(),
        'hashtags' => '#robotika #medis #karyasiswa',
    ]);

    // Pencarian dengan tag query param
    $responseTag = $this->get(route('berita.index', ['tag' => 'robotika']));
    $responseTag->assertStatus(200);
    $responseTag->assertInertia(fn (Assert $page) => $page
        ->component('Public/Berita/Index')
        ->has('beritaList.data', 1)
        ->where('beritaList.data.0.slug', 'proyek-robotika-pengantar-obat')
    );

    // Pencarian dengan search query q containing #
    $responseSearch = $this->get(route('berita.index', ['q' => '#robotika']));
    $responseSearch->assertStatus(200);
    $responseSearch->assertInertia(fn (Assert $page) => $page
        ->component('Public/Berita/Index')
        ->has('beritaList.data', 1)
    );
});
