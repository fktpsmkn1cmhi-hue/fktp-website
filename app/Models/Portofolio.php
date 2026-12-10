<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Portofolio extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'portofolios';

    protected $fillable = [
        'user_id',
        'judul',
        'deskripsi',
        'kategori',
        'peran',
        'teknologi',
        'tahun',
        'gambar_path',
        'file_path',
        'original_file_path',
        'watermark_paths',
        'watermark_cover_path',
        'watermark_status',
        'watermark_error',
        'file_name',
        'mime_type',
        'file_size',
        'tautan_eksternal',
        'tanggal_karya',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_karya' => 'date',
            'file_size' => 'integer',
            'tahun' => 'integer',
            'watermark_paths' => 'array',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function isPdf(): bool
    {
        return $this->mime_type === 'application/pdf';
    }

    public function isImage(): bool
    {
        return is_string($this->mime_type) && str_starts_with($this->mime_type, 'image/');
    }
}
