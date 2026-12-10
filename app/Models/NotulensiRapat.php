<?php

namespace App\Models;

use App\Models\Concerns\TracksDeletedBy;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class NotulensiRapat extends Model
{
    use HasFactory, SoftDeletes, TracksDeletedBy;

    protected function trashLegacyOwnerColumn(): ?string
    {
        return 'notulis_id';
    }

    protected $table = 'notulensi_rapat';

    protected $fillable = [
        'notulis_id',
        'judul',
        'tipe_rapat',
        'divisi',
        'tanggal_rapat',
        'jam_rapat',
        'tempat',
        'agenda',
        'pembahasan',
        'hasil_keputusan',
        'status',
        'peserta_hadir',
        'file_lampiran_url',
        'lampiran_path',
        'lampiran_name',
        'lampiran_mime',
        'lampiran_size',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_rapat' => 'date',
            'lampiran_size' => 'integer',
        ];
    }

    public function notulis(): BelongsTo
    {
        return $this->belongsTo(User::class, 'notulis_id');
    }

    public function peserta(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'notulensi_peserta', 'notulensi_id', 'user_id')
            ->withTimestamps();
    }

    public function tindakLanjut(): HasMany
    {
        return $this->hasMany(NotulensiTindakLanjut::class, 'notulensi_id');
    }

    public function komentar(): HasMany
    {
        return $this->hasMany(NotulensiKomentar::class, 'notulensi_id')->latest();
    }
}
