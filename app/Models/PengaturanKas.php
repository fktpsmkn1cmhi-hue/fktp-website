<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PengaturanKas extends Model
{
    protected $table = 'pengaturan_kas';

    protected $fillable = [
        'nominal_standar',
        'periode_tipe',
        'hari_rutin',
        'updated_by',
    ];

    protected function casts(): array
    {
        return [
            'nominal_standar' => 'integer',
        ];
    }

    public static function current(): self
    {
        return self::firstOrCreate([], [
            'nominal_standar' => 5000,
            'periode_tipe' => 'mingguan',
            'hari_rutin' => 'Sabtu',
        ]);
    }

    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }
}
