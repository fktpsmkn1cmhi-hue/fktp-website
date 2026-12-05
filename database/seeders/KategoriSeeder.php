<?php

namespace Database\Seeders;

use App\Models\KategoriBerita;
use App\Models\KategoriKegiatan;
use Illuminate\Database\Seeder;

class KategoriSeeder extends Seeder
{
    public function run(): void
    {
        // Kategori Berita (Tanpa Fasilitas, Workshop, dan Seminar)
        $kategoriBerita = [
            [
                'nama' => 'Prestasi & Juara',
                'slug' => 'prestasi-dan-juara',
                'warna_badge' => 'emerald',
                'deskripsi' => 'Kabar pencapaian, piala, dan kejuaraan siswa perwakilan FKTP di berbagai tingkatan.',
            ],
            [
                'nama' => 'Kumpul Rutin & Latihan',
                'slug' => 'kumpul-rutin-dan-latihan',
                'warna_badge' => 'purple',
                'deskripsi' => 'Catatan dan liputan agenda latihan bersama antarsub-divisi ekstrakurikuler.',
            ],
            [
                'nama' => 'Pengumuman Resmi',
                'slug' => 'pengumuman-resmi',
                'warna_badge' => 'secondary',
                'deskripsi' => 'Maklumat resmi dari pembina dan pengurus untuk seluruh civitas organisasi FKTP.',
            ],
            [
                'nama' => 'Pengabdian Sosial',
                'slug' => 'pengabdian-sosial',
                'warna_badge' => 'emerald',
                'deskripsi' => 'Aksi bakti masyarakat, donasi peduli, dan kontribusi pemuda untuk lingkungan sekitar.',
            ],
            [
                'nama' => 'Agenda & Liputan Acara',
                'slug' => 'agenda-dan-liputan-acara',
                'warna_badge' => 'primary',
                'deskripsi' => 'Dokumentasi dan rangkuman serangkaian acara tahunan, pameran, serta kemah organisasi.',
            ],
        ];

        foreach ($kategoriBerita as $kb) {
            KategoriBerita::firstOrCreate(['slug' => $kb['slug']], $kb);
        }

        // Kategori Kegiatan (Pusat Kegiatan FKTP)
        $kategoriKegiatan = [
            [
                'nama' => 'Kumpul Rutin',
                'slug' => 'kumpul-rutin',
                'deskripsi' => 'Pertemuan berkala mingguan untuk koordinasi divisi, sharing peminatan, dan latihan karya.',
            ],
            [
                'nama' => 'Event Khusus',
                'slug' => 'event-khusus',
                'deskripsi' => 'Perlombaan eksternal, pekan kreasi pelajar, kemah kepemimpinan, dan peringatan hari besar.',
            ],
            [
                'nama' => 'Jadwal Kegiatan',
                'slug' => 'jadwal-kegiatan',
                'deskripsi' => 'Kalender jadwal lengkap aktivitas FKTP dari latihan hingga evaluasi berkala.',
            ],
            [
                'nama' => 'Perencanaan Kegiatan',
                'slug' => 'perencanaan-kegiatan',
                'deskripsi' => 'Rencana program kerja semesteran yang sedang dirumuskan oleh tim pembina dan pengurus.',
            ],
            [
                'nama' => 'Dokumentasi Kegiatan',
                'slug' => 'dokumentasi-kegiatan',
                'deskripsi' => 'Arsip foto dan video liputan seluruh momen berharga perjalanan kegiatan FKTP.',
            ],
        ];

        foreach ($kategoriKegiatan as $kk) {
            KategoriKegiatan::firstOrCreate(['slug' => $kk['slug']], $kk);
        }
    }
}
