<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection;

class Angkatan extends Model
{
    protected $fillable = [
        'angkatan_fktp',
        'angkatan_sekolah',
        'tahun',
        'tahun_kelulusan',
    ];

    protected function casts(): array
    {
        return [
            'angkatan_fktp' => 'integer',
            'angkatan_sekolah' => 'integer',
            'tahun' => 'integer',
            'tahun_kelulusan' => 'integer',
        ];
    }

    public function getLabelAttribute(): string
    {
        return self::formatLabel($this->angkatan_fktp, $this->angkatan_sekolah);
    }

    public static function formatLabel(?int $angkatanFktp, ?int $angkatanSekolah): string
    {
        if ($angkatanFktp && $angkatanSekolah) {
            return "Angkatan {$angkatanFktp} (@{$angkatanSekolah})";
        }

        if ($angkatanSekolah) {
            return "@{$angkatanSekolah}";
        }

        return '-';
    }

    /**
     * @return Collection<int, array{id: int, angkatan_fktp: int, angkatan_sekolah: int, tahun: int, tahun_kelulusan: int, label: string}>
     */
    public static function options(): Collection
    {
        $rows = self::query()
            ->orderBy('tahun')
            ->orderBy('angkatan_fktp')
            ->get();

        if ($rows->isEmpty()) {
            $default = self::firstOrCreate(
                ['angkatan_fktp' => 1],
                ['angkatan_sekolah' => 51, 'tahun' => 2026, 'tahun_kelulusan' => 2029]
            );
            $rows = collect([$default]);
        }

        return $rows->map(fn (self $item) => [
            'id' => $item->id,
            'angkatan_fktp' => $item->angkatan_fktp,
            'angkatan_sekolah' => $item->angkatan_sekolah,
            'tahun' => $item->tahun,
            'tahun_kelulusan' => $item->tahun_kelulusan ?? ($item->tahun + 3),
            'label' => $item->label,
        ]);
    }
}
