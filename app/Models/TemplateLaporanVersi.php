<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TemplateLaporanVersi extends Model
{
    protected $table = 'template_laporan_versi';

    protected $fillable = [
        'template_laporan_id',
        'versi',
        'catatan_versi',
        'file_path',
        'file_name',
        'mime_type',
        'file_size',
        'uploaded_by',
    ];

    protected function casts(): array
    {
        return [
            'versi' => 'integer',
            'file_size' => 'integer',
        ];
    }

    public function template(): BelongsTo
    {
        return $this->belongsTo(TemplateLaporan::class, 'template_laporan_id');
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }
}
