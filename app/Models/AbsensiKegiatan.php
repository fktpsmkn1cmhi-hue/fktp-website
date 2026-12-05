<?php

namespace App\Models;

use App\Enums\MetodeAbsensi;
use App\Enums\StatusAbsensi;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AbsensiKegiatan extends Model
{
    use HasFactory;

    protected $table = 'absensi_kegiatan';

    protected $fillable = [
        'kegiatan_id',
        'user_id',
        'status',
        'metode',
        'dicatat_oleh',
        'alasan_diwakilkan',
        'catatan',
        'foto_bukti_path',
        'waktu_absen',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => StatusAbsensi::class,
            'metode' => MetodeAbsensi::class,
            'waktu_absen' => 'datetime',
        ];
    }

    public function kegiatan(): BelongsTo
    {
        return $this->belongsTo(Kegiatan::class, 'kegiatan_id');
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
