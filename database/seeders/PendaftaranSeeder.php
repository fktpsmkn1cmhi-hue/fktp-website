<?php

namespace Database\Seeders;

use App\Enums\StatusPendaftaran;
use App\Models\PendaftaranCalonAnggota;
use Illuminate\Database\Seeder;

class PendaftaranSeeder extends Seeder
{
    public function run(): void
    {
        $calon = [
            [
                'nama_lengkap' => 'Alif Firmansyah',
                'no_hp' => '081299887711',
                'email' => 'alif.firmansyah@student.sch.id',
                'kelas' => 'X-RPL 2',
                'jurusan' => 'Rekayasa Perangkat Lunak',
                'alasan_gabung' => 'Ingin memperdalam keahlian IoT, robotika, dan berkontribusi dalam riset inovasi teknologi sekolah bersama tim FKTP.',
                'status' => StatusPendaftaran::MenungguKonfirmasi,
            ],
            [
                'nama_lengkap' => 'Nabila Putri Cahyani',
                'no_hp' => '082233445566',
                'email' => 'nabila.putri@student.sch.id',
                'kelas' => 'X-TKJ 1',
                'jurusan' => 'Teknik Komputer & Jaringan',
                'alasan_gabung' => 'Tertarik dengan pengembangan perangkat lunak open-source dan ingin belajar kepemimpinan melalui program kerja FKTP.',
                'status' => StatusPendaftaran::MenungguKonfirmasi,
            ],
            [
                'nama_lengkap' => 'Rizky Pratama',
                'no_hp' => '085811223344',
                'email' => 'rizky.pratama@student.sch.id',
                'kelas' => 'X-SIJA 1',
                'jurusan' => 'Sistem Informasi, Jaringan & Aplikasi',
                'alasan_gabung' => 'Ingin aktif berorganisasi dan mengasah kemampuan riset teknologi tepat guna di FKTP Bandung.',
                'status' => StatusPendaftaran::MenungguKonfirmasi,
            ],
            [
                'nama_lengkap' => 'Rayhan Al-Farisi',
                'no_hp' => '085712345678',
                'email' => 'anggota@fktp.sch.id',
                'kelas' => 'XI-RPL 1',
                'jurusan' => 'Rekayasa Perangkat Lunak',
                'alasan_gabung' => 'Siap berkontribusi aktif dalam pengembangan proyek inovasi teknologi FKTP.',
                'status' => StatusPendaftaran::Diterima,
            ],
        ];

        foreach ($calon as $item) {
            PendaftaranCalonAnggota::firstOrCreate(
                ['no_hp' => $item['no_hp']],
                $item
            );
        }
    }
}
