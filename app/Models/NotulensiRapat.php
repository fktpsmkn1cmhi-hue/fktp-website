<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class NotulensiRapat extends Model
{
    use HasFactory;
    use HasFactory, SoftDeletes;

    protected $table = 'notulensi_rapat';

    protected $fillable = [
        'notulis_id',
        'judul',
        'tipe_rapat',
        'divisi',
        'tanggal_rapat',
        'tempat',
        'agenda',
        'hasil_keputusan',
        'peserta_hadir',
        'file_lampiran_url',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_rapat' => 'date',
        ];
    }

    public function notulis(): BelongsTo
    {
        return $this->belongsTo(User::class, 'notulis_id');
    }
}
