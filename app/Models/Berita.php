<?php

namespace App\Models;

use App\Models\Concerns\TracksDeletedBy;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Berita extends Model
{
    use HasFactory, SoftDeletes, TracksDeletedBy;

    protected function trashLegacyOwnerColumn(): ?string
    {
        return 'penulis_id';
    }

    public const TARGET_AUDIENS_LABELS = [
        'publik' => 'Publik (Website Umum)',
        'internal_semua' => 'Internal: Anggota, Pengurus & Mentor',
        'pengurus' => 'Internal: Pengurus Saja',
        'anggota_pengurus' => 'Internal: Anggota & Pengurus Saja',
        'pengurus_mentor' => 'Internal: Pengurus & Mentor Saja',
    ];

    protected $table = 'berita';

    protected $fillable = [
        'penulis_id',
        'kategori_id',
        'judul',
        'slug',
        'ringkasan',
        'konten',
        'gambar_utama',
        'caption_gambar',
        'estimasi_baca',
        'jumlah_pembaca',
        'is_featured',
        'is_published',
        'target_audiens',
        'published_at',
        'tipe_prestasi',
        'rincian_prestasi',
        'hashtags',
    ];

    protected function casts(): array
    {
        return [
            'is_featured' => 'boolean',
            'is_published' => 'boolean',
            'published_at' => 'datetime',
        ];
    }

    public function scopePublicOnly(Builder $query): Builder
    {
        return $query->where(function (Builder $q) {
            $q->where('target_audiens', 'publik')
                ->orWhereNull('target_audiens');
        });
    }

    public function scopeInternalVisibleToRole(Builder $query, string $role): Builder
    {
        if ($role === 'admin') {
            return $query->where('target_audiens', '!=', 'publik')
                ->whereNotNull('target_audiens');
        }

        $allowed = match ($role) {
            'pengurus' => ['internal_semua', 'pengurus', 'anggota_pengurus', 'pengurus_mentor'],
            'anggota' => ['internal_semua', 'anggota_pengurus'],
            'mentor' => ['internal_semua', 'pengurus_mentor'],
            default => [],
        };

        if (empty($allowed)) {
            return $query->whereRaw('1 = 0');
        }

        return $query->whereIn('target_audiens', $allowed);
    }

    public function penulis(): BelongsTo
    {
        return $this->belongsTo(User::class, 'penulis_id');
    }

    public function kategori(): BelongsTo
    {
        return $this->belongsTo(KategoriBerita::class, 'kategori_id');
    }

    public function komentar(): HasMany
    {
        return $this->hasMany(KomentarBerita::class, 'berita_id')->where('is_approved', true)->latest();
    }
}
