<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class LaporanKegiatan extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'laporan_kegiatan';

    protected $fillable = [
        'nama_kegiatan',
        'kegiatan_id',
        'mentor_id',
        'ringkasan_pelaksanaan',
        'kendala',
        'rekomendasi',
        'total_hadir',
        'file_laporan_url',
    ];

    public function getJudulKegiatanAttribute(): string
    {
        return $this->nama_kegiatan ?: ($this->kegiatan?->nama_kegiatan ?: 'Laporan Kegiatan #'.$this->id);
    }

    public function kegiatan(): BelongsTo
    {
        return $this->belongsTo(Kegiatan::class);
    }

    public function mentor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'mentor_id');
    }
}
