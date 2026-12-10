<?php

namespace App\Models;

use App\Models\Concerns\TracksDeletedBy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class TemplateLaporan extends Model
{
    use SoftDeletes, TracksDeletedBy;

    protected function trashLegacyOwnerColumn(): ?string
    {
        return 'created_by';
    }

    protected $table = 'template_laporan';

    protected $fillable = [
        'nama',
        'kategori',
        'deskripsi',
        'active_version_id',
        'created_by',
    ];

    public function versions(): HasMany
    {
        return $this->hasMany(TemplateLaporanVersi::class, 'template_laporan_id')->orderByDesc('versi');
    }

    public function activeVersion(): BelongsTo
    {
        return $this->belongsTo(TemplateLaporanVersi::class, 'active_version_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
