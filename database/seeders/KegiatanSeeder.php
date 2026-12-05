<?php

namespace Database\Seeders;

use App\Enums\StatusKegiatan;
use App\Models\DokumentasiKegiatan;
use App\Models\KategoriKegiatan;
use App\Models\Kegiatan;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class KegiatanSeeder extends Seeder
{
    public function run(): void
    {
        $mentor = User::where('role', 'mentor')->first() ?? User::first();
        $admin = User::where('role', 'admin')->first() ?? User::first();

        $katKumpul = KategoriKegiatan::where('slug', 'kumpul-rutin')->first();
        $katEvent = KategoriKegiatan::where('slug', 'event-khusus')->first();
        $katJadwal = KategoriKegiatan::where('slug', 'jadwal-kegiatan')->first();
        $katRencana = KategoriKegiatan::where('slug', 'perencanaan-kegiatan')->first();

        // 1. Kegiatan: Kumpul Evaluasi Tengah Semester
        $keg1 = Kegiatan::firstOrCreate(
            ['slug' => 'kumpul-evaluasi-tengah-semester-2025'],
            [
                'kategori_id' => $katKumpul->id,
                'mentor_id' => $mentor->id,
                'nama_kegiatan' => 'Kumpul Evaluasi Tengah Semester',
                'deskripsi' => 'Rapat koordinasi dan pemaparan kemajuan proyek riset serta program kerja seluruh divisi ekstrakurikuler.',
                'tujuan' => 'Mengevaluasi kinerja pengurus dan capaian portofolio siswa selama paruh pertama semester.',
                'lokasi' => 'Aula Graha Utama FKTP',
                'tipe_lokasi' => 'offline',
                'tanggal_mulai' => Carbon::now()->addDays(5)->toDateString(),
                'waktu_mulai' => '14:30:00',
                'waktu_selesai' => '17:00:00',
                'kuota_peserta' => 80,
                'is_public' => true,
                'status' => StatusKegiatan::Direncanakan,
                'gambar_banner' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuDTf_bfIhvygzyNNwFUmun8Jhs254s4Xg31qlOBjafVJ7c-z1pVvpTGl1ndaqO9ERIofFVo4534rilUWpx_SNMz4UxLZWc3CZ3XQgZnceY1A98v_JcJ_1PfOD8Kx-PvdMHrKVTYZqrWSle5-dWtHm2DJRgeJqGgrRrs46yjDviwaKjRFrIxC18DTwym-vMAuYeJDqk6sZq3yjNHH1SVwQcesQeMee4wO4o618R5jGzrjfzmFAov4wLrqw',
            ]
        );

        // 2. Kegiatan: Masterclass Penulisan Karya Ilmiah
        $keg2 = Kegiatan::firstOrCreate(
            ['slug' => 'masterclass-penulisan-karya-ilmiah-2025'],
            [
                'kategori_id' => $katEvent->id,
                'mentor_id' => $mentor->id,
                'nama_kegiatan' => 'Masterclass Penulisan Karya Ilmiah',
                'deskripsi' => 'Bimbingan intensif penyusunan naskah riset, metodologi ilmiah, dan teknik presentasi kompetisi sains nasional.',
                'tujuan' => 'Mempersiapkan delegasi siswa untuk seleksi kompetisi inovasi pelajar tingkat nasional.',
                'lokasi' => 'Hybrid (Lab Komputer & Zoom)',
                'tipe_lokasi' => 'hybrid',
                'tautan_online' => 'https://meet.google.com/fktp-ilmiah',
                'tanggal_mulai' => Carbon::now()->addDays(9)->toDateString(),
                'waktu_mulai' => '09:00:00',
                'waktu_selesai' => '12:00:00',
                'kuota_peserta' => 100,
                'is_public' => true,
                'status' => StatusKegiatan::Direncanakan,
                'gambar_banner' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuCymymKiGflZ-o_L7wav51HQxfoUJesdLJdLSygs35nD0z-z4VKu0yF0GUHfRD2HjglX9vrlrHbtL-TOZmqjoMRXqPY9kgfL-0xeqhmeDr4j205la7TsYUQB0umvk7mzpTWGDedu-hN-5VSgKODvG1Tnz1sh7RaClE0C8ZX3YY8LUlSb2ur4Rxb0rKD4OkEO5yc1L3FeBmgrJc-4Xb4i4Alo4cD6OvAFJ9EjQXEXTqdZ3kJrW1HZD6YFw',
            ]
        );

        // 3. Kegiatan: Pameran Karya Ekskul & Expo Siswa
        $keg3 = Kegiatan::firstOrCreate(
            ['slug' => 'pameran-karya-ekskul-dan-expo-siswa-2025'],
            [
                'kategori_id' => $katEvent->id,
                'mentor_id' => $mentor->id,
                'nama_kegiatan' => 'Pameran Karya Ekskul & Expo Siswa',
                'deskripsi' => 'Gelar expo karya cipta inovatif, stan interaktif seni, dan demonstrasi prototipe buatan siswa FKTP.',
                'tujuan' => 'Mengenalkan hasil riset dan kreativitas ekstrakurikuler kepada khalayak umum dan calon siswa baru.',
                'lokasi' => 'Lapangan Plaza Kreatif FKTP',
                'tipe_lokasi' => 'offline',
                'tanggal_mulai' => Carbon::now()->addDays(17)->toDateString(),
                'waktu_mulai' => '08:00:00',
                'waktu_selesai' => '16:00:00',
                'kuota_peserta' => 300,
                'is_public' => true,
                'status' => StatusKegiatan::Direncanakan,
                'gambar_banner' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuBI0CbHKNCK1JFIS7zVaY53izk5nq13zW5052HxPLL3y6CKtHt-w-iPyfZvwJm_A0XQhfem3bXL0RKCR5AMmD0hRFqkAjLdRa9GQ1dSzhYOzg1QzHvyoNPFcwoB-l9MYE9lgcktAW3pK7b65kPX_tiR7ZCu5BmnrcuVEMyf4wrrLaEU2f-T4nkMVYIKP2nRaH0jP8p_G8DV4HUOowzKJTKBJFy44FhKjFbZekvAYDygabmnqdm_xeZqow',
            ]
        );

        // 4. Kegiatan Perencanaan: Program Inkubasi Teknologi Desa
        Kegiatan::firstOrCreate(
            ['slug' => 'perencanaan-program-inkubasi-teknologi-desa-2025'],
            [
                'kategori_id' => $katRencana->id,
                'mentor_id' => $mentor->id,
                'nama_kegiatan' => 'Perencanaan Program Inkubasi Teknologi Tepat Guna Desa',
                'deskripsi' => 'Penyusunan proposal implementasi alat panel surya hibrida dan irigasi pintar ke sekolah satelit di wilayah pedesaan.',
                'tujuan' => 'Mematangkan jadwal riset lapangan dan estimasi anggaran komponen.',
                'lokasi' => 'Ruang Riset Siswa FKTP',
                'tipe_lokasi' => 'offline',
                'tanggal_mulai' => Carbon::now()->addDays(25)->toDateString(),
                'waktu_mulai' => '15:00:00',
                'waktu_selesai' => '17:30:00',
                'kuota_peserta' => 25,
                'is_public' => true,
                'status' => StatusKegiatan::Direncanakan,
                'gambar_banner' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuAmhbSlM92sWcfdrV52sPMi_adBWyKfC6-kLzVv1I8X2vkKEswU4x5DBTv3wL8faVlQjJJXQ7ugS3i6Qtbyi7t7K75UaQpU4pNgpxh_2fct33O42wG7i47Lx6jSb5E833FdmVwA3kegN6pFNnArGbsHJgPrlm5CYwOpfxEouV19DgdWFDH2kYsii5HW2c184eIlq4A3ftEhWbBXo9fzwl_v-M9Se_5R7q5H5cOsKn_xMLa5AwOjJu5ocA',
            ]
        );

        // Dokumentasi Kegiatan
        $dokumentasiItems = [
            [
                'kegiatan_id' => $keg1->id,
                'uploader_id' => $admin->id,
                'judul' => 'Sesi Presentasi Riset Siswa di Panggung Kejuaraan',
                'file_path' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuDZm5qwehNda9Clj_aYLtAQKwJ3xyEYe76Cs-du67BVCOoB_tdpvGDUYAcQ4C3E3ZIdIFPXN0_TmY8eK7WJt9V9DjiTOySy8fWhYfqRjRmAr91J22tmpnSCsVFt5n7KgkYfidr709pAO91hWwzVP48jleKS6FpIY1Gb9rMTJCRpWxX3jqVYSc2tqZasJiOL1ryH_keqxq8CyG1DdKbxlHso6KULrvQPzluYIRCjtn6x6zIyA9ZvBKLbXw',
                'tipe' => 'foto',
                'caption' => 'Tanya jawab komprehensif bersama dewan juri pada babak final inovasi.',
                'is_public' => true,
            ],
            [
                'kegiatan_id' => $keg1->id,
                'uploader_id' => $admin->id,
                'judul' => 'Penyerahan Medali Emas & Trofi Gubernur',
                'file_path' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuA6bOibquxcGRZ35tOTHKmyJy9j4neluq0XJjjxFmhNsxGkkb6A38lOzkQ1gnLCIwVRy_LruPc7knrRWPlTB2fv5jAZc_tyM5D2jCpTOUCmM_na0GBVtH-50PEO0los5n8LQk_aZORLBsqrFpIC9D8cXut8mZDEle0HWk-OpKvZvRjwQwzo6LLsT_qJi6aJqbhJCEQgctQBPNtNxpYiqe54saNP2MZAVC_crEd7z9QOPVLaq6TI0CFLnQ',
                'tipe' => 'foto',
                'caption' => 'Penganugerahan trofi bergilir kepada kontingen inovasi FKTP.',
                'is_public' => true,
            ],
            [
                'kegiatan_id' => $keg2->id,
                'uploader_id' => $admin->id,
                'judul' => 'Kemah Kepemimpinan & Refleksi Malam',
                'file_path' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuAMV4hp7DRqaamrknDQlD3CA9b4RDNTLTJG4FHSwXPPeITtHx8vjDtCeucy4K9e1iONPXJcscYd8APRYRZzJXuoo8Gzurkiv1JLAY8WBmKnrgAsGj8E52PuxTRa67JNMb_m0YmE6c2fcmEr5m1dEXRGnS9F1l9VR5jky_3hKnWv5CbcUJ6HBhbvILHsqWfNhACimnZvJYTLtJGymccOKMimH892mDuEgvG7dVIvITKPcQrWgPwNCBqohg',
                'tipe' => 'foto',
                'caption' => 'Suasana keakraban api unggun dan pemantapan visi kepemimpinan.',
                'is_public' => true,
            ],
        ];

        foreach ($dokumentasiItems as $dok) {
            DokumentasiKegiatan::firstOrCreate(['judul' => $dok['judul']], $dok);
        }
    }
}
