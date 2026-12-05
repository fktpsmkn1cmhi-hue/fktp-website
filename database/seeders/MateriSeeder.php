<?php

namespace Database\Seeders;

use App\Enums\Role;
use App\Models\AnggotaProfile;
use App\Models\MateriKegiatan;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class MateriSeeder extends Seeder
{
    public function run(): void
    {
        $pengurus = User::where('email', 'pengurus@fktp.sch.id')->first();
        if ($pengurus) {
            AnggotaProfile::updateOrCreate(
                ['user_id' => $pengurus->id],
                [
                    'kelas' => 'XII-RPL 1',
                    'jurusan' => 'Rekayasa Perangkat Lunak',
                    'angkatan' => '2023/2024',
                    'status' => 'aktif',
                    'jabatan' => 'ketua',
                    'divisi' => 'Robotika',
                    'minat_bakat' => 'Robotika & Manajemen Tim',
                ]
            );
        }

        // Akun Sekretaris
        $sekre = User::firstOrCreate(
            ['email' => 'sekretaris@fktp.sch.id'],
            [
                'name' => 'Tiara Zhafirah',
                'password' => Hash::make('password'),
                'role' => Role::Pengurus,
                'no_hp' => '082155667788',
            ]
        );
        AnggotaProfile::updateOrCreate(
            ['user_id' => $sekre->id],
            [
                'kelas' => 'XI-RPL 2',
                'jurusan' => 'Rekayasa Perangkat Lunak',
                'angkatan' => '2024/2025',
                'status' => 'aktif',
                'jabatan' => 'sekretaris',
                'divisi' => 'Multimedia',
                'minat_bakat' => 'Administrasi & Desain Media',
            ]
        );

        // Akun Bendahara
        $bendahara = User::firstOrCreate(
            ['email' => 'bendahara@fktp.sch.id'],
            [
                'name' => 'Zahra Amelia',
                'password' => Hash::make('password'),
                'role' => Role::Pengurus,
                'no_hp' => '082199881122',
            ]
        );
        AnggotaProfile::updateOrCreate(
            ['user_id' => $bendahara->id],
            [
                'kelas' => 'XI-TKJ 1',
                'jurusan' => 'Teknik Komputer & Jaringan',
                'angkatan' => '2024/2025',
                'status' => 'aktif',
                'jabatan' => 'bendahara',
                'divisi' => 'Riset IoT',
                'minat_bakat' => 'Manajemen Finansial & IoT Hardware',
            ]
        );

        $mentor = User::where('role', 'mentor')->first() ?? $pengurus;

        $materiList = [
            [
                'uploader_id' => $mentor->id,
                'judul' => 'Modul Praktikum IoT & Sensor ESP32',
                'slug' => Str::slug('Modul Praktikum IoT & Sensor ESP32'),
                'kategori' => 'modul',
                'deskripsi' => 'Panduan instalasi firmware dan pemrograman mikrocontroller ESP32 dengan sensor suhu dan kelembaban.',
                'status' => 'siap',
            ],
            [
                'uploader_id' => $pengurus->id,
                'judul' => 'Materi Kumpul Rutin #12: Robotika Beroda',
                'slug' => Str::slug('Materi Kumpul Rutin 12 Robotika Beroda'),
                'kategori' => 'materi',
                'deskripsi' => 'Dasar kinematika roda omni dan pengendalian motor DC menggunakan modul driver L298N.',
                'status' => 'siap',
            ],
            [
                'uploader_id' => $sekre->id,
                'judul' => 'Draft Desain PDH FKTP Angkatan 2025 Opsi B',
                'slug' => Str::slug('Draft Desain PDH FKTP Angkatan 2025 Opsi B'),
                'kategori' => 'desain_pdh',
                'deskripsi' => 'Mockup kemeja PDH resmi kombinasi warna biru dongker, hitam, dan bordir logo FKTP Bandung.',
                'status' => 'review',
            ],
        ];

        foreach ($materiList as $mat) {
            MateriKegiatan::firstOrCreate(['slug' => $mat['slug']], $mat);
        }
    }
}
