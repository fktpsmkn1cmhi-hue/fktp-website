<?php

namespace App\Models;

use App\Enums\StatusAbsensi;
use App\Enums\StatusKegiatan;
use App\Models\Concerns\TracksDeletedBy;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Kegiatan extends Model
{
    use HasFactory, SoftDeletes, TracksDeletedBy;

    protected function trashLegacyOwnerColumn(): ?string
    {
        return 'mentor_id';
    }

    protected $table = 'kegiatan';

    protected $fillable = [
        'kategori_id',
        'mentor_id',
        'nama_kegiatan',
        'slug',
        'deskripsi',
        'tujuan',
        'lokasi',
        'tipe_lokasi',
        'tautan_online',
        'tanggal_mulai',
        'tanggal_selesai',
        'waktu_mulai',
        'waktu_selesai',
        'kuota_peserta',
        'is_public',
        'status',
        'gambar_banner',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_mulai' => 'date',
            'tanggal_selesai' => 'date',
            'is_public' => 'boolean',
            'status' => StatusKegiatan::class,
        ];
    }

    public function kategori(): BelongsTo
    {
        return $this->belongsTo(KategoriKegiatan::class, 'kategori_id');
    }

    public function mentor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'mentor_id');
    }

    public function laporan(): HasMany
    {
        return $this->hasMany(LaporanKegiatan::class, 'kegiatan_id');
    }

    public function dokumentasi(): HasMany
    {
        return $this->hasMany(DokumentasiKegiatan::class, 'kegiatan_id');
    }

    public function absensi(): HasMany
    {
        return $this->hasMany(AbsensiKegiatan::class, 'kegiatan_id');
    }

    public function jumlahHadir(): int
    {
        return $this->absensi()->where('status', StatusAbsensi::Hadir->value)->count();
    }
}
