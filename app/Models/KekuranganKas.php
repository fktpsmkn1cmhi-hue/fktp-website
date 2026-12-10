<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class KekuranganKas extends Model
{
    protected $table = 'kekurangan_kas';

    protected $fillable = [
        'user_id',
        'periode_asal_id',
        'periode_tujuan_id',
        'pembayaran_asal_id',
        'jumlah',
        'jumlah_terbayar',
        'status',
        'terlunasi_pada_periode_id',
        'terlunasi_at',
        'dibuat_oleh',
    ];

    protected function casts(): array
    {
        return [
            'jumlah' => 'integer',
            'jumlah_terbayar' => 'integer',
            'terlunasi_at' => 'datetime',
        ];
    }

    public function sisa(): int
    {
        return max(0, (int) $this->jumlah - (int) $this->jumlah_terbayar);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function periodeAsal(): BelongsTo
    {
        return $this->belongsTo(PeriodeKas::class, 'periode_asal_id');
    }

    public function periodeTujuan(): BelongsTo
    {
        return $this->belongsTo(PeriodeKas::class, 'periode_tujuan_id');
    }

    public function pembayaranAsal(): BelongsTo
    {
        return $this->belongsTo(PembayaranKas::class, 'pembayaran_asal_id');
    }
}
