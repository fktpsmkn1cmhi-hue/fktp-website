<?php

namespace App\Enums;

enum StatusPendaftaran: string
{
    case MenungguKonfirmasi = 'menunggu_konfirmasi';
    case Diterima = 'diterima';
    case Ditolak = 'ditolak';

    public function label(): string
    {
        return match ($this) {
            self::MenungguKonfirmasi => 'Menunggu Konfirmasi',
            self::Diterima => 'Diterima',
            self::Ditolak => 'Ditolak',
        };
    }
}
