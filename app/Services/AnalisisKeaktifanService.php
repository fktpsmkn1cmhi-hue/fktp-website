<?php

namespace App\Services;

use App\Enums\Role;
use App\Models\AbsensiKegiatan;
use App\Models\Kegiatan;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Collection;

class AnalisisKeaktifanService
{
    public const JUMLAH_KEGIATAN_ANALISIS = 5;

    /**
     * Mengambil daftar kegiatan terakhir yang sudah lewat atau selesai sebagai dasar evaluasi.
     *
     * @return Collection<int, Kegiatan>
     */
    public function getRecentKegiatan(int $limit = self::JUMLAH_KEGIATAN_ANALISIS): Collection
    {
        $today = Carbon::now('Asia/Jakarta')->toDateString();

        return Kegiatan::where(function ($q) use ($today) {
            $q->whereDate('tanggal_mulai', '<=', $today)
                ->orWhere('status', 'selesai');
        })
            ->latest('tanggal_mulai')
            ->take($limit)
            ->get();
    }

    /**
     * Hitung statistik kehadiran dan status keaktifan untuk satu anggota secara deterministik di PHP.
     *
     * @param  Collection<int, Kegiatan>|null  $kegiatanList
     * @return array{user_id: int, nama: string, kelas: string, jurusan: string, kehadiran: array{total: int, hadir: int, izin: int, sakit: int, alpa: int, persentase: int}, status_keaktifan: 'aktif'|'berisiko_pasif'|'pasif'}
     */
    public function hitungKeaktifanAnggota(User $user, ?Collection $kegiatanList = null): array
    {
        $kegiatanList ??= $this->getRecentKegiatan();
        $profile = $user->anggotaProfile;
        $totalKegiatan = $kegiatanList->count();

        if ($totalKegiatan === 0) {
            return [
                'user_id' => $user->id,
                'nama' => $user->name,
                'kelas' => $profile?->kelas ?? '-',
                'jurusan' => $profile?->jurusan ?? '-',
                'kehadiran' => [
                    'total' => 0,
                    'hadir' => 0,
                    'izin' => 0,
                    'sakit' => 0,
                    'alpa' => 0,
                    'persentase' => 100,
                ],
                'status_keaktifan' => 'aktif',
            ];
        }

        $kegiatanIds = $kegiatanList->pluck('id')->toArray();

        $absensiRecords = AbsensiKegiatan::where('user_id', $user->id)
            ->whereIn('kegiatan_id', $kegiatanIds)
            ->get()
            ->keyBy('kegiatan_id');

        $hadir = 0;
        $izin = 0;
        $sakit = 0;
        $alpa = 0;

        foreach ($kegiatanIds as $kegId) {
            $record = $absensiRecords->get($kegId);
            if (! $record) {
                // Tidak ada catatan absensi dianggap alpa
                $alpa++;
            } else {
                $statusVal = $record->status instanceof \BackedEnum ? $record->status->value : (string) $record->status;
                match ($statusVal) {
                    'hadir' => $hadir++,
                    'izin' => $izin++,
                    'sakit' => $sakit++,
                    default => $alpa++,
                };
            }
        }

        $persentase = (int) round(($hadir / $totalKegiatan) * 100);

        // Aturan eksplisit status keaktifan (Logika PHP):
        // 1. Pasif: persentase < 40% atau alpa >= 3 kali dalam N kegiatan terakhir
        // 2. Berisiko Pasif: persentase antara 40% - 59% atau alpa 2 kali
        // 3. Aktif: persentase >= 60% dan alpa <= 1 kali
        if ($persentase < 40 || $alpa >= 3) {
            $status = 'pasif';
        } elseif ($persentase < 60 || $alpa === 2) {
            $status = 'berisiko_pasif';
        } else {
            $status = 'aktif';
        }

        return [
            'user_id' => $user->id,
            'nama' => $user->name,
            'kelas' => $profile?->kelas ?? '-',
            'jurusan' => $profile?->jurusan ?? '-',
            'kehadiran' => [
                'total' => $totalKegiatan,
                'hadir' => $hadir,
                'izin' => $izin,
                'sakit' => $sakit,
                'alpa' => $alpa,
                'persentase' => $persentase,
            ],
            'status_keaktifan' => $status,
        ];
    }

    /**
     * Hitung status keaktifan seluruh anggota yang terdaftar dengan profil aktif.
     *
     * @return array{ringkasan: array{aktif: int, berisiko_pasif: int, pasif: int, total: int}, daftar: array<int, array<string, mixed>>, kegiatan_count: int}
     */
    public function analisisSeluruhAnggota(): array
    {
        $kegiatanList = $this->getRecentKegiatan();

        $anggotaUsers = User::where('role', Role::Anggota->value)
            ->whereHas('anggotaProfile', function ($q) {
                $q->where('status', 'aktif');
            })
            ->with('anggotaProfile')
            ->get();

        $daftar = [];
        $ringkasan = [
            'aktif' => 0,
            'berisiko_pasif' => 0,
            'pasif' => 0,
            'total' => $anggotaUsers->count(),
        ];

        foreach ($anggotaUsers as $u) {
            $hasil = $this->hitungKeaktifanAnggota($u, $kegiatanList);
            $daftar[] = $hasil;
            $ringkasan[$hasil['status_keaktifan']]++;
        }

        return [
            'ringkasan' => $ringkasan,
            'daftar' => $daftar,
            'kegiatan_count' => $kegiatanList->count(),
        ];
    }
}
