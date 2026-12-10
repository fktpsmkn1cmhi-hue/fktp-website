<?php

namespace App\Models;

use App\Models\Concerns\TracksDeletedBy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class PemasukanKas extends Model
{
    use SoftDeletes;
    use TracksDeletedBy;

    protected $table = 'pemasukan_kas';

    protected $fillable = [
        'sumber',
        'nominal',
        'tanggal',
        'catatan',
        'bukti_path',
        'periode_kas_id',
        'is_otomatis',
        'dicatat_oleh',
        'deleted_by',
    ];

    protected function trashLegacyOwnerColumn(): ?string
    {
        return 'dicatat_oleh';
    }

    protected function casts(): array
    {
        return [
            'nominal' => 'integer',
            'tanggal' => 'date',
            'is_otomatis' => 'boolean',
        ];
    }

    public function periode(): BelongsTo
    {
        return $this->belongsTo(PeriodeKas::class, 'periode_kas_id');
    }

    public function pencatat(): BelongsTo
    {
        return $this->belongsTo(User::class, 'dicatat_oleh');
    }
}
