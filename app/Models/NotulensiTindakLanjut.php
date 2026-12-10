<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class NotulensiTindakLanjut extends Model
{
    protected $table = 'notulensi_tindak_lanjut';

    protected $fillable = [
        'notulensi_id',
        'uraian',
        'penanggung_jawab_id',
        'penanggung_jawab_nama',
        'tenggat',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'tenggat' => 'date',
        ];
    }

    public function notulensi(): BelongsTo
    {
        return $this->belongsTo(NotulensiRapat::class, 'notulensi_id');
    }

    public function penanggungJawab(): BelongsTo
    {
        return $this->belongsTo(User::class, 'penanggung_jawab_id');
    }
}
