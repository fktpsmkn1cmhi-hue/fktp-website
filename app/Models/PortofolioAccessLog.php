<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PortofolioAccessLog extends Model
{
    public $timestamps = false;

    protected $table = 'portofolio_access_logs';

    protected $fillable = [
        'portofolio_id',
        'user_id',
        'ip_address',
        'user_agent',
        'halaman',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'halaman' => 'integer',
            'created_at' => 'datetime',
        ];
    }

    public function portofolio(): BelongsTo
    {
        return $this->belongsTo(Portofolio::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
