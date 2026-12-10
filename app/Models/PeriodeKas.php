<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class PeriodeKas extends Model
{
    protected $table = 'periode_kas';

    protected $fillable = [
        'nama',
        'tipe',
        'tanggal_mulai',
        'tanggal_selesai',
        'nominal_standar',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_mulai' => 'date',
            'tanggal_selesai' => 'date',
            'nominal_standar' => 'integer',
        ];
    }

    public function pembayaran(): HasMany
    {
        return $this->hasMany(PembayaranKas::class, 'periode_kas_id');
    }

    public function pemasukanOtomatis(): HasOne
    {
        return $this->hasOne(PemasukanKas::class, 'periode_kas_id');
    }
}
