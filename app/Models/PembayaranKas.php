<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PembayaranKas extends Model
{
    protected $table = 'pembayaran_kas';

    protected $fillable = [
        'periode_kas_id',
        'user_id',
        'nominal_bayar',
        'nominal_tagihan',
        'kekurangan_dibawa',
        'lunas_dengan_kekurangan',
        'status',
        'tanggal_bayar',
        'catatan',
        'dicatat_oleh',
    ];

    protected function casts(): array
    {
        return [
            'nominal_bayar' => 'integer',
            'nominal_tagihan' => 'integer',
            'kekurangan_dibawa' => 'integer',
            'lunas_dengan_kekurangan' => 'boolean',
            'tanggal_bayar' => 'date',
        ];
    }

    public function periode(): BelongsTo
    {
        return $this->belongsTo(PeriodeKas::class, 'periode_kas_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function pencatat(): BelongsTo
    {
        return $this->belongsTo(User::class, 'dicatat_oleh');
    }
}
