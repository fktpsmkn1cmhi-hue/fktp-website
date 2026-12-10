<?php

namespace App\Models;

use App\Enums\Role;
use App\Models\Concerns\TracksDeletedBy;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable, SoftDeletes, TracksDeletedBy;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'username',
        'email',
        'password',
        'initial_password',
        'role',
        'no_hp',
        'avatar_url',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'initial_password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'verified_at' => 'datetime',
            'verification_requested_at' => 'datetime',
            'is_verified' => 'boolean',
            'password' => 'hashed',
            'role' => Role::class,
        ];
    }

    public function isVerifiedByAdmin(): bool
    {
        return $this->isAdmin() || (bool) $this->is_verified;
    }

    public function isAdmin(): bool
    {
        return $this->role === Role::Admin;
    }

    public function isPengurus(): bool
    {
        return $this->role === Role::Pengurus;
    }

    public function isMentor(): bool
    {
        return $this->role === Role::Mentor;
    }

    public function isAnggota(): bool
    {
        return $this->role === Role::Anggota;
    }

    public function isUser(): bool
    {
        return $this->role === Role::User;
    }

    public function isAuthorizedOfficer(): bool
    {
        if (! $this->role) {
            return false;
        }

        $role = is_string($this->role) ? $this->role : $this->role->value;
        if ($role === 'admin') {
            return true;
        }
        if ($role === 'pengurus') {
            $divisi = strtolower(trim($this->anggotaProfile?->divisi ?? ''));
            $jabatan = strtolower(trim($this->anggotaProfile?->jabatan ?? ''));

            return $divisi === 'inti'
                || in_array($jabatan, ['ketua', 'wakil_ketua', 'wakil ketua', 'wakil', 'sekretaris', 'bendahara', 'osis'], true)
                || str_contains($jabatan, 'ketua')
                || str_contains($jabatan, 'sekretaris')
                || str_contains($jabatan, 'bendahara')
                || str_contains($jabatan, 'osis');
        }

        return false;
    }

    public function isPengurusInti(): bool
    {
        return $this->isAuthorizedOfficer();
    }

    public function isSekretaris(): bool
    {
        $role = is_string($this->role) ? $this->role : $this->role?->value;
        $jabatan = strtolower(trim((string) ($this->anggotaProfile?->jabatan ?? '')));

        if (in_array($role, ['admin', 'pengurus'], true) && str_contains($jabatan, 'sekretaris')) {
            return true;
        }

        return $this->isAdmin() && ($jabatan === '' || $jabatan === 'admin');
    }

    public function isBendahara(): bool
    {
        $role = is_string($this->role) ? $this->role : $this->role?->value;
        $jabatan = strtolower(trim((string) ($this->anggotaProfile?->jabatan ?? '')));

        if (in_array($role, ['admin', 'pengurus'], true) && str_contains($jabatan, 'bendahara')) {
            return true;
        }

        return $this->isAdmin() && ($jabatan === '' || $jabatan === 'admin');
    }

    public function canUploadLaporan(): bool
    {
        return $this->isSekretaris() || $this->isBendahara();
    }

    public function isPengurusOrPembina(): bool
    {
        $role = is_string($this->role) ? $this->role : $this->role?->value;

        return in_array($role, ['admin', 'pengurus', 'mentor'], true);
    }

    public function canRecordDiwakilkan(): bool
    {
        $role = is_string($this->role) ? $this->role : $this->role?->value;
        if ($role === 'admin') {
            return true;
        }

        if ($role === 'pengurus') {
            $profile = $this->anggotaProfile;
            if (! $profile) {
                return false;
            }

            $divisi = strtolower(trim($profile->divisi ?? ''));
            if ($divisi === 'pendidikan') {
                return true;
            }

            $jabatan = strtolower(trim($profile->jabatan ?? ''));

            return in_array($jabatan, ['ketua', 'wakil', 'wakil ketua', 'wakil_ketua', 'sekretaris', 'bendahara'], true);
        }

        return false;
    }

    public function canViewAllAbsensi(): bool
    {
        $role = is_string($this->role) ? $this->role : $this->role?->value;

        return in_array($role, ['admin', 'mentor', 'pengurus'], true);
    }

    public function canViewBuktiFoto(AbsensiKegiatan $absensi): bool
    {
        if ($this->id === $absensi->user_id) {
            return true;
        }

        $role = is_string($this->role) ? $this->role : $this->role?->value;

        return in_array($role, ['admin', 'mentor', 'pengurus'], true);
    }

    public function anggotaProfile(): HasOne
    {
        return $this->hasOne(AnggotaProfile::class);
    }

    public function portofolios(): HasMany
    {
        return $this->hasMany(Portofolio::class, 'user_id');
    }

    public function verifier(): BelongsTo
    {
        return $this->belongsTo(self::class, 'verified_by');
    }

    public function berita(): HasMany
    {
        return $this->hasMany(Berita::class, 'penulis_id');
    }

    public function kegiatanBinaan(): HasMany
    {
        return $this->hasMany(Kegiatan::class, 'mentor_id');
    }

    public function absensi(): HasMany
    {
        return $this->hasMany(AbsensiKegiatan::class, 'user_id');
    }

    public function absensiDicatat(): HasMany
    {
        return $this->hasMany(AbsensiKegiatan::class, 'dicatat_oleh');
    }
}
