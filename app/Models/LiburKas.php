<?php

namespace App\Models;

use App\Models\Concerns\TracksDeletedBy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class LiburKas extends Model
{
    use SoftDeletes;
    use TracksDeletedBy;

    protected $table = 'libur_kas';

    protected $fillable = [
        'tanggal',
        'alasan',
        'dibuat_oleh',
        'deleted_by',
    ];

    protected function casts(): array
    {
        return [
            'tanggal' => 'date',
        ];
    }

    public function pembuat(): BelongsTo
    {
        return $this->belongsTo(User::class, 'dibuat_oleh');
    }

    protected function trashLegacyOwnerColumn(): ?string
    {
        return 'dibuat_oleh';
    }
}
