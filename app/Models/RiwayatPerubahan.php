<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RiwayatPerubahan extends Model
{
    protected $table = 'riwayat_perubahan';

    protected $fillable = [
        'modul',
        'entitas_tipe',
        'entitas_id',
        'aksi',
        'ringkasan',
        'perubahan',
        'user_id',
    ];

    protected function casts(): array
    {
        return [
            'perubahan' => 'array',
        ];
    }

    public static function catat(
        string $modul,
        string $entitasTipe,
        int $entitasId,
        string $aksi,
        string $ringkasan,
        ?User $actor = null,
        ?array $perubahan = null
    ): self {
        return self::create([
            'modul' => $modul,
            'entitas_tipe' => $entitasTipe,
            'entitas_id' => $entitasId,
            'aksi' => $aksi,
            'ringkasan' => $ringkasan,
            'perubahan' => $perubahan,
            'user_id' => $actor?->id,
        ]);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
