<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class JatahPemakaianAgen extends Model
{
    use HasFactory;

    protected $table = 'jatah_pemakaian_agen';

    protected $fillable = [
        'user_id',
        'jenis_fitur',
        'tanggal',
        'jumlah_pemakaian',
    ];

    protected function casts(): array
    {
        return [
            'jumlah_pemakaian' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
