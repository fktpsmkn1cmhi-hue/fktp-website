<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection;

class Jurusan extends Model
{
    protected $fillable = [
        'kode',
        'nama',
        'lama_studi',
    ];

    protected function casts(): array
    {
        return [
            'lama_studi' => 'integer',
        ];
    }

    public function getLabelAttribute(): string
    {
        return "{$this->nama} ({$this->kode})";
    }

    /**
     * @return Collection<int, array{id: int, kode: string, nama: string, lama_studi: int, label: string}>
     */
    public static function options(): Collection
    {
        return self::query()
            ->orderBy('nama')
            ->get()
            ->map(fn (self $item) => [
                'id' => $item->id,
                'kode' => $item->kode,
                'nama' => $item->nama,
                'lama_studi' => $item->lama_studi,
                'label' => $item->label,
            ]);
    }
}
