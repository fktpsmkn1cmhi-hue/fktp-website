<?php

namespace App\Models;

use App\Enums\StatusPendaftaran;
use App\Models\Concerns\TracksDeletedBy;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class PendaftaranCalonAnggota extends Model
{
    use HasFactory, SoftDeletes, TracksDeletedBy;

    protected $table = 'pendaftaran_calon_anggota';

    protected $fillable = [
        'nama_lengkap',
        'no_hp',
        'email',
        'kelas',
        'jurusan',
        'angkatan_sekolah',
        'alasan_gabung',
        'username_otomatis',
        'password_otomatis',
        'user_id',
        'status',
        'catatan_admin',
        'dikonfirmasi_oleh',
        'dikonfirmasi_pada',
    ];

    protected function casts(): array
    {
        return [
            'status' => StatusPendaftaran::class,
            'dikonfirmasi_pada' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function verifikator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'dikonfirmasi_oleh');
    }
}
