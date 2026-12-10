<?php

namespace App\Models;

use App\Models\Concerns\TracksDeletedBy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class PengeluaranKas extends Model
{
    use SoftDeletes;
    use TracksDeletedBy;

    protected $table = 'pengeluaran_kas';

    protected $fillable = [
        'kategori',
        'nominal',
        'tanggal',
        'catatan',
        'bukti_path',
        'dicatat_oleh',
        'deleted_by',
    ];

    protected function casts(): array
    {
        return [
            'nominal' => 'integer',
            'tanggal' => 'date',
        ];
    }

    public function pencatat(): BelongsTo
    {
        return $this->belongsTo(User::class, 'dicatat_oleh');
    }

    protected function trashLegacyOwnerColumn(): ?string
    {
        return 'dicatat_oleh';
    }
}
