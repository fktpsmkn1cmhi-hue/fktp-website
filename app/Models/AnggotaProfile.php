<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AnggotaProfile extends Model
{
    use HasFactory;

    private const BULAN_INDONESIA = [
        1 => 'Januari',
        2 => 'Februari',
        3 => 'Maret',
        4 => 'April',
        5 => 'Mei',
        6 => 'Juni',
        7 => 'Juli',
        8 => 'Agustus',
        9 => 'September',
        10 => 'Oktober',
        11 => 'November',
        12 => 'Desember',
    ];

    protected $fillable = [
        'user_id',
        'kelas',
        'jurusan',
        'angkatan',
        'angkatan_fktp',
        'angkatan_sekolah',
        'tahun_angkatan',
        'tahun_kelulusan',
        'status',
        'jabatan',
        'tanggal_lahir',
        'divisi',
        'minat_bakat',
        'bio',
        'pengalaman',
        'keahlian',
        'email_kontak',
        'tampilkan_email',
        'tampilkan_tanggal_lahir',
        'onboarding_completed',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_lahir' => 'date',
            'angkatan_fktp' => 'integer',
            'angkatan_sekolah' => 'integer',
            'tahun_angkatan' => 'integer',
            'tahun_kelulusan' => 'integer',
            'tampilkan_email' => 'boolean',
            'tampilkan_tanggal_lahir' => 'boolean',
            'onboarding_completed' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function getFormattedKelasAttribute(): string
    {
        $rawKelas = trim((string) ($this->kelas ?? ''));
        if ($rawKelas === '' || $rawKelas === '-') {
            return '-';
        }

        // Jika kelas hanya huruf (misal: A, B, C) atau "Kelas C", gabungkan dengan kode jurusan (misal: SIJA C)
        if (preg_match('/^(?:kelas\s+)?([A-Za-z0-9]{1,2})$/i', $rawKelas, $m)) {
            $huruf = strtoupper($m[1]);
            $jurusan = trim((string) ($this->jurusan ?? ''));

            if ($jurusan !== '' && $jurusan !== '-') {
                if (preg_match('/\(([^)]+)\)\s*$/', $jurusan, $jm)) {
                    return strtoupper(trim($jm[1])).' '.$huruf;
                }

                $found = Jurusan::where('nama', $jurusan)
                    ->orWhere('kode', $jurusan)
                    ->first();

                if ($found && $found->kode) {
                    return strtoupper($found->kode).' '.$huruf;
                }

                return $jurusan.' '.$huruf;
            }

            return $huruf;
        }

        return $rawKelas;
    }

    public function getFormattedAngkatanAttribute(): string
    {
        if ($this->angkatan_fktp && $this->angkatan_sekolah) {
            return Angkatan::formatLabel($this->angkatan_fktp, $this->angkatan_sekolah);
        }

        if ($this->angkatan && str_contains($this->angkatan, 'Angkatan')) {
            return $this->angkatan;
        }

        return '-';
    }

    public function getFormattedTanggalLahirAttribute(): string
    {
        if (! $this->tanggal_lahir) {
            return '-';
        }

        $bulan = self::BULAN_INDONESIA[(int) $this->tanggal_lahir->format('n')] ?? $this->tanggal_lahir->format('F');

        return $this->tanggal_lahir->format('j').' '.$bulan.' '.$this->tanggal_lahir->format('Y');
    }

    /**
     * @return array<int, string>
     */
    public function getKeahlianListAttribute(): array
    {
        $raw = $this->keahlian ?: $this->minat_bakat ?: '';
        if (trim($raw) === '') {
            return [];
        }

        return collect(explode(',', $raw))
            ->map(fn (string $item) => trim($item))
            ->filter()
            ->values()
            ->all();
    }
}
