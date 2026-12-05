<?php

namespace Database\Seeders;

use App\Models\Berita;
use App\Models\KategoriBerita;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class BeritaSeeder extends Seeder
{
    public function run(): void
    {
        $penulis = User::where('email', 'admin@fktp.sch.id')->first() ?? User::first();
        $kategoriPengumuman = KategoriBerita::where('slug', 'pengumuman-resmi')->first()
            ?? KategoriBerita::first();

        // 1 Berita: Peresmian di Tanggal 27 September
        Berita::create([
            'penulis_id' => $penulis->id,
            'kategori_id' => $kategoriPengumuman->id,
            'judul' => 'Peresmian di Tanggal 27 September',
            'slug' => 'peresmian-di-tanggal-27-september',
            'ringkasan' => 'Pengumuman resmi agenda peresmian Forum Kancah Teknologi Pembangunan Bandung (FKTP) yang akan diselenggarakan pada tanggal 27 September mendatang.',
            'konten' => '<p class="lead">Forum Kancah Teknologi Pembangunan Bandung (FKTP) dengan bangga mengumumkan pelaksanaan agenda peresmian resmi yang dijadwalkan pada tanggal 27 September mendatang.</p>
            <h2>Langkah Awal Kolaborasi Teknologi</h2>
            <p>Agenda peresmian ini menandai dimulainya serangkaian program pembinaan, riset rekayasa, dan pengembangan inovasi teknologi bagi siswa di lingkungan Kota Bandung. Seluruh pengurus, mentor, dan dewan pembina mengundang rekan-rekan pelajar untuk bersama-sama menyukseskan acara ini.</p>
            <p>Rincian jadwal teknis, tata tertib kegiatan, serta dokumentasi foto dan liputan visual akan diperbarui secara berkala pada laman berita ini menyusul pelaksanaan acara.</p>',
            'gambar_utama' => 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80',
            'caption_gambar' => 'Dokumentasi foto resmi peresmian akan menyusul setelah agenda terlaksana.',
            'estimasi_baca' => '2 Menit Baca',
            'jumlah_pembaca' => 120,
            'is_featured' => true,
            'is_published' => true,
            'published_at' => Carbon::parse('2026-09-18 10:00:00'),
        ]);
    }
}
