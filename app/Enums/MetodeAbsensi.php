<?php

namespace App\Enums;

enum MetodeAbsensi: string
{
    case Mandiri = 'mandiri';
    case Diwakilkan = 'diwakilkan';

    public function label(): string
    {
        return match ($this) {
            self::Mandiri => 'Mandiri',
            self::Diwakilkan => 'Diwakilkan',
        };
    }
}
