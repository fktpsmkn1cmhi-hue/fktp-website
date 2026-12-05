<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MateriTeks extends Model
{
    use HasFactory;

    protected $table = 'materi_teks';

    protected $fillable = [
        'materi_id',
        'urutan',
        'isi',
        'jumlah_karakter',
    ];

    public function materi(): BelongsTo
    {
        return $this->belongsTo(MateriKegiatan::class, 'materi_id');
    }
}
