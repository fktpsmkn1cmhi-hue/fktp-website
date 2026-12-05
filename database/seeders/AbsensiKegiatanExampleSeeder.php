<?php

namespace Database\Seeders;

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
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AbsensiKegiatanExampleSeeder extends Seeder
{
    /**
     * Run the database seeds.
     * PERHATIAN: Seeder ini dibuat terpisah dan hanya dijalankan manual untuk pengujian rekap:
     * php artisan db:seed --class=AbsensiKegiatanExampleSeeder
     */
    public function run(): void
    {
        $kategori = KategoriKegiatan::firstOrCreate(
            ['slug' => 'kumpul-rutin'],
            ['nama' => 'Kumpul Rutin', 'deskripsi' => 'Pertemuan mingguan berkala']
        );

        // Buat pengurus Pendidikan pencatat jika belum ada
        $pengurusPencatat = User::firstOrCreate(
            ['email' => 'pengurus.pendidikan@fktp.sch.id'],
            [
                'name' => 'Fadhil Ihsan',
                'username' => 'fadhil_pendidikan',
                'password' => Hash::make('password123'),
                'role' => Role::Pengurus,
                'no_hp' => '081299887766',
            ]
        );

        AnggotaProfile::firstOrCreate(
            ['user_id' => $pengurusPencatat->id],
            [
                'kelas' => 'XII RPL 1',
                'jurusan' => 'RPL',
                'angkatan' => '2025/2026',
                'status' => 'aktif',
                'divisi' => Divisi::Pendidikan->value,
                'jabatan' => Jabatan::Anggota->value,
            ]
        );

        // Buat beberapa anggota contoh untuk riwayat absensi
        $sampleAnggota = [];
        $daftarNama = [
            ['nama' => 'Aditya Pratama', 'user' => 'aditya_p', 'kelas' => 'X RPL 1'],
            ['nama' => 'Bella Safira', 'user' => 'bella_s', 'kelas' => 'X TKJ 2'],
            ['nama' => 'Citra Kirana', 'user' => 'citra_k', 'kelas' => 'XI RPL 2'],
            ['nama' => 'Dimas Wicaksono', 'user' => 'dimas_w', 'kelas' => 'XI TKJ 1'],
            ['nama' => 'Eka Rahmawati', 'user' => 'eka_r', 'kelas' => 'X MM 1'],
        ];

        foreach ($daftarNama as $idx => $item) {
            $user = User::firstOrCreate(
                ['username' => $item['user']],
                [
                    'name' => $item['nama'],
                    'email' => "{$item['user']}@fktp.sch.id",
                    'password' => Hash::make('password123'),
                    'role' => Role::Anggota,
                    'no_hp' => '0813000000'.($idx + 1),
                ]
            );

            AnggotaProfile::firstOrCreate(
                ['user_id' => $user->id],
                [
                    'kelas' => $item['kelas'],
                    'jurusan' => 'Teknologi Informasi',
                    'angkatan' => '2026/2027',
                    'status' => 'aktif',
                    'divisi' => Divisi::Robotika->value,
                    'jabatan' => Jabatan::Anggota->value,
                ]
            );

            $sampleAnggota[] = $user;
        }

        // Buat 2 Kegiatan dengan tanggal lampau
        $kegiatan1 = Kegiatan::firstOrCreate(
            ['slug' => 'workshop-iot-esp32-lampau'],
            [
                'kategori_id' => $kategori->id,
                'nama_kegiatan' => 'Workshop IoT ESP32 & MQTT',
                'deskripsi' => 'Pengenalan mikrokontroler dan telemetri sensor.',
                'tujuan' => 'Meningkatkan skill embedded systems anggota.',
                'lokasi' => 'Lab IoT Kampus 1',
                'tipe_lokasi' => 'offline',
                'tanggal_mulai' => Carbon::now('Asia/Jakarta')->subDays(14)->format('Y-m-d'),
                'tanggal_selesai' => Carbon::now('Asia/Jakarta')->subDays(14)->format('Y-m-d'),
                'waktu_mulai' => '08:00:00',
                'waktu_selesai' => '12:00:00',
                'kuota_peserta' => 40,
                'is_public' => false,
                'status' => StatusKegiatan::Selesai,
            ]
        );

        $kegiatan2 = Kegiatan::firstOrCreate(
            ['slug' => 'kumpul-rutin-robotika-lampau'],
            [
                'kategori_id' => $kategori->id,
                'nama_kegiatan' => 'Kumpul Rutin Algoritma Robot Line Follower',
                'deskripsi' => 'Kalibrasi sensor dan tuning PID controller.',
                'tujuan' => 'Persiapan tim lomba robotika tingkat provinsi.',
                'lokasi' => 'Ruang Ekstrakurikuler',
                'tipe_lokasi' => 'offline',
                'tanggal_mulai' => Carbon::now('Asia/Jakarta')->subDays(7)->format('Y-m-d'),
                'tanggal_selesai' => Carbon::now('Asia/Jakarta')->subDays(7)->format('Y-m-d'),
                'waktu_mulai' => '13:00:00',
                'waktu_selesai' => '16:00:00',
                'kuota_peserta' => 30,
                'is_public' => false,
                'status' => StatusKegiatan::Selesai,
            ]
        );

        // Rekam data absensi lampau untuk kegiatan 1
        $statuses = [
            StatusAbsensi::Hadir,
            StatusAbsensi::Hadir,
            StatusAbsensi::Izin,
            StatusAbsensi::Sakit,
            StatusAbsensi::Alpa,
        ];

        foreach ($sampleAnggota as $i => $anggota) {
            $status = $statuses[$i % count($statuses)];
            $isMandiri = $status === StatusAbsensi::Hadir && $i === 0;

            AbsensiKegiatan::firstOrCreate(
                [
                    'kegiatan_id' => $kegiatan1->id,
                    'user_id' => $anggota->id,
                ],
                [
                    'status' => $status,
                    'metode' => $isMandiri ? MetodeAbsensi::Mandiri : MetodeAbsensi::Diwakilkan,
                    'dicatat_oleh' => $isMandiri ? null : $pengurusPencatat->id,
                    'alasan_diwakilkan' => $isMandiri ? null : ($status === StatusAbsensi::Hadir ? 'Kendala smartphone' : 'Pemberitahuan izin keluarga'),
                    'catatan' => 'Riwayat contoh seeder.',
                    'waktu_absen' => Carbon::parse($kegiatan1->tanggal_mulai.' 08:30:00', 'Asia/Jakarta'),
                ]
            );
        }

        // Rekam data absensi lampau untuk kegiatan 2
        foreach ($sampleAnggota as $i => $anggota) {
            $status = $i < 4 ? StatusAbsensi::Hadir : StatusAbsensi::Izin;

            AbsensiKegiatan::firstOrCreate(
                [
                    'kegiatan_id' => $kegiatan2->id,
                    'user_id' => $anggota->id,
                ],
                [
                    'status' => $status,
                    'metode' => MetodeAbsensi::Diwakilkan,
                    'dicatat_oleh' => $pengurusPencatat->id,
                    'alasan_diwakilkan' => $status === StatusAbsensi::Hadir ? 'Diabsenkan panitia di meja registrasi' : 'Mengikuti kompetisi lain',
                    'catatan' => 'Riwayat contoh seeder kegiatan 2.',
                    'waktu_absen' => Carbon::parse($kegiatan2->tanggal_mulai.' 13:15:00', 'Asia/Jakarta'),
                ]
            );
        }
    }
}
