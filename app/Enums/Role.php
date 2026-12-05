<?php

namespace App\Enums;

enum Role: string
{
    case Admin = 'admin';
    case Pengurus = 'pengurus';
    case Mentor = 'mentor';
    case Anggota = 'anggota';
    case User = 'user';

    public function label(): string
    {
        return match ($this) {
            self::Admin => 'Admin (Pembina)',
            self::Pengurus => 'Pengurus Siswa',
            self::Mentor => 'Mentor / Pelatih',
            self::Anggota => 'Anggota Resmi',
            self::User => 'Pengunjung Umum',
        };
    }
}
