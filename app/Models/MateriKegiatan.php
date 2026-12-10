<?php

namespace App\Models;

use App\Models\Concerns\TracksDeletedBy;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class MateriKegiatan extends Model
{
    use HasFactory, SoftDeletes, TracksDeletedBy;

    protected function trashLegacyOwnerColumn(): ?string
    {
        return 'uploader_id';
    }

    protected $table = 'materi_kegiatan';

    protected $fillable = [
        'uploader_id',
        'kegiatan_id',
        'judul',
        'slug',
        'kategori',
        'deskripsi',
        'file_url',
        'file_path',
        'status',
        'status_ekstraksi',
        'pesan_error_ekstraksi',
    ];

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploader_id');
    }

    public function kegiatan(): BelongsTo
    {
        return $this->belongsTo(Kegiatan::class, 'kegiatan_id');
    }

    public function teksEkstraksi(): HasMany
    {
        return $this->hasMany(MateriTeks::class, 'materi_id')->orderBy('urutan');
    }
}
