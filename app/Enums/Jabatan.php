<?php

namespace App\Enums;

enum Jabatan: string
{
    case Ketua = 'ketua';
    case Wakil = 'wakil';
    case Sekretaris = 'sekretaris';
    case Bendahara = 'bendahara';
    case Anggota = 'anggota';

    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }

    /**
     * Cocokkan input teks ke Enum Jabatan (tidak peka huruf besar-kecil, mengabaikan spasi,
     * serta memetakan 'wakil ketua' atau 'wakil_ketua' menjadi 'wakil').
     */
    public static function matchNormalized(?string $input): ?self
    {
        if (! $input) {
            return null;
        }

        $clean = strtolower(trim($input));
        if (in_array($clean, ['wakil', 'wakil ketua', 'wakil_ketua', 'wakil-ketua'])) {
            return self::Wakil;
        }

        foreach (self::cases() as $case) {
            if (strtolower($case->value) === $clean) {
                return $case;
            }
        }

        return null;
    }
}
