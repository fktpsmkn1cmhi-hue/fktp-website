<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class NotulensiKomentar extends Model
{
    protected $table = 'notulensi_komentar';

    protected $fillable = [
        'notulensi_id',
        'user_id',
        'isi',
    ];

    public function notulensi(): BelongsTo
    {
        return $this->belongsTo(NotulensiRapat::class, 'notulensi_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
