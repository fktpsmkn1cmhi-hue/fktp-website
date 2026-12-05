<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AgenPercakapan extends Model
{
    use HasFactory;

    protected $table = 'agen_percakapan';

    protected $fillable = [
        'user_id',
        'peran_pengirim',
        'pesan',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
