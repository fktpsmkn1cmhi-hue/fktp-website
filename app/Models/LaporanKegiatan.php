<?php

namespace App\Models;

use App\Models\Concerns\TracksDeletedBy;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class LaporanKegiatan extends Model
{
    use HasFactory, SoftDeletes, TracksDeletedBy;

    protected function trashLegacyOwnerColumn(): ?string
    {
        return 'mentor_id';
    }

    protected $table = 'laporan_kegiatan';

    protected $fillable = [
        'nama_kegiatan',
        'kategori',
        'periode',
        'kegiatan_id',
        'template_laporan_id',
        'mentor_id',
        'ringkasan_pelaksanaan',
        'kendala',
        'rekomendasi',
        'total_hadir',
        'file_laporan_url',
        'private_file_path',
        'private_file_name',
        'private_mime_type',
        'private_file_size',
    ];

    protected function casts(): array
    {
        return [
            'total_hadir' => 'integer',
            'private_file_size' => 'integer',
        ];
    }

    public function getJudulKegiatanAttribute(): string
    {
        return $this->nama_kegiatan ?: ($this->kegiatan?->nama_kegiatan ?: 'Laporan Kegiatan #'.$this->id);
    }

    public function kegiatan(): BelongsTo
    {
        return $this->belongsTo(Kegiatan::class);
    }

    public function template(): BelongsTo
    {
        return $this->belongsTo(TemplateLaporan::class, 'template_laporan_id');
    }

    public function mentor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'mentor_id');
    }
}
