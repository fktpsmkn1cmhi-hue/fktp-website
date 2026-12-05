<?php

namespace App\Enums;

enum Divisi: string
{
    case Pendidikan = 'Pendidikan';
    case Robotika = 'Robotika';
    case Multimedia = 'Multimedia';
    case RisetIoT = 'Riset IoT';
    case Humas = 'Humas';
    case Acara = 'Acara';
    case Media = 'Media';
    case DanaUsaha = 'Dana Usaha';

    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }

    /**
     * Cek apakah nama divisi valid (tidak peka huruf besar-kecil dan mengabaikan spasi luar).
     */
    public static function matchNormalized(?string $input): ?self
    {
        if (! $input) {
            return null;
        }

        $clean = strtolower(trim($input));
        foreach (self::cases() as $case) {
            if (strtolower($case->value) === $clean) {
                return $case;
            }
        }

        return null;
    }
}
