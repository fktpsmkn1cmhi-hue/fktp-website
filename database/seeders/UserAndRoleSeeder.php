<?php

namespace Database\Seeders;

use App\Enums\Role;
use App\Models\AnggotaProfile;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserAndRoleSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Akun Admin (Pembina Utama)
        $admin = User::firstOrCreate(
            ['email' => 'admin@fktp.sch.id'],
            [
                'name' => 'Dra. Endang Sulistyowati',
                'username' => 'admin',
                'password' => Hash::make('password'),
                'role' => Role::Admin,
                'no_hp' => '081234567890',
                'avatar_url' => 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=200&auto=format&fit=crop',
            ]
        );
        $admin->update(['username' => 'admin']);

        // Akun Admin Khusus Zafiradminuy
        $zafiraAdmin = User::updateOrCreate(
            ['username' => 'zafiradminuy'],
            [
                'name' => 'Zafira Admin',
                'email' => 'zafiradminuy@fktp.sch.id',
                'password' => Hash::make('tiaranih123'),
                'role' => Role::Admin,
            ]
        );
        $zafiraAdmin->forceFill([
            'is_verified' => true,
            'verified_at' => now(),
        ])->save();

        // Akun Admin Tiara Zafira
        $tiaraAdmin = User::updateOrCreate(
            ['email' => 'tiarazafirap@gmail.com'],
            [
                'name' => 'Tiara Zafira',
                'username' => 'tiarazafirap',
                'password' => Hash::make('asahiwife'),
                'role' => Role::Admin,
            ]
        );
        $tiaraAdmin->forceFill([
            'is_verified' => true,
            'verified_at' => now(),
        ])->save();

        // 2. Akun Pengurus (Siswa Pengurus Ekskul)
        $pengurus = User::firstOrCreate(
            ['email' => 'pengurus@fktp.sch.id'],
            [
                'name' => 'Fajar Andika',
                'username' => 'pengurus',
                'password' => Hash::make('password'),
                'role' => Role::Pengurus,
                'no_hp' => '082144556677',
                'avatar_url' => 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=200&auto=format&fit=crop',
            ]
        );
        $pengurus->update(['username' => 'pengurus']);

        // 3. Akun Mentor (Pelatih / Pembina Teknis)
        $mentor = User::firstOrCreate(
            ['email' => 'mentor@fktp.sch.id'],
            [
                'name' => 'Budi Hartono, S.Kom',
                'username' => 'mentor',
                'password' => Hash::make('password'),
                'role' => Role::Mentor,
                'no_hp' => '081399887766',
                'avatar_url' => 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop',
            ]
        );
        $mentor->update(['username' => 'mentor']);

        // 4. Akun Anggota (Siswa Anggota Resmi)
        $anggota = User::firstOrCreate(
            ['email' => 'anggota@fktp.sch.id'],
            [
                'name' => 'Rayhan Al-Farisi',
                'username' => 'anggota',
                'password' => Hash::make('password'),
                'role' => Role::Anggota,
                'no_hp' => '085712345678',
                'avatar_url' => 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=200&auto=format&fit=crop',
            ]
        );
        $anggota->update(['username' => 'anggota']);

        AnggotaProfile::firstOrCreate(
            ['user_id' => $anggota->id],
            [
                'kelas' => 'XI-RPL 1',
                'jurusan' => 'Rekayasa Perangkat Lunak',
                'jabatan' => 'Anggota Aktif',
                'divisi' => 'Pendidikan',
                'tanggal_lahir' => '2009-03-12',
                'angkatan' => 'Angkatan 1 (@51)',
                'angkatan_fktp' => 1,
                'angkatan_sekolah' => 51,
                'tahun_angkatan' => 2026,
                'status' => 'aktif',
                'minat_bakat' => 'Teknologi Terapan, Robotika, Riset Energi',
                'keahlian' => 'Teknologi Terapan, Robotika, Riset Energi',
            ]
        );

        // 5. Akun Pengunjung Umum (User)
        User::firstOrCreate(
            ['email' => 'user@example.com'],
            [
                'name' => 'Dimas Aditya',
                'password' => Hash::make('password'),
                'role' => Role::User,
                'no_hp' => '089611223344',
            ]
        );
    }
}
