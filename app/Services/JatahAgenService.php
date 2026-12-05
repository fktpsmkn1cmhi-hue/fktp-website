<?php

namespace App\Services;

use App\Models\JatahPemakaianAgen;
use App\Models\User;
use Carbon\Carbon;

class JatahAgenService
{
    private const TIMEZONE = 'Asia/Jakarta';

    /**
     * Dapatkan tanggal hari ini dalam format Y-m-d sesuai zona waktu Asia/Jakarta.
     */
    public function getTodayDate(): string
    {
        return Carbon::now(self::TIMEZONE)->toDateString();
    }

    /**
     * Dapatkan batas pemakaian harian untuk jenis fitur tertentu.
     */
    public function getLimit(string $jenisFitur): int
    {
        return (int) config("agen.limits.{$jenisFitur}", 10);
    }

    /**
     * Cek apakah user masih diperbolehkan menggunakan fitur agen hari ini.
     * Admin tidak dikenai batasan (unlimited).
     */
    public function bolehPakai(User $user, string $jenisFitur): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        $limit = $this->getLimit($jenisFitur);
        if ($limit <= 0) {
            return false;
        }

        $pemakaian = JatahPemakaianAgen::where('user_id', $user->id)
            ->where('jenis_fitur', $jenisFitur)
            ->whereDate('tanggal', $this->getTodayDate())
            ->value('jumlah_pemakaian') ?? 0;

        return $pemakaian < $limit;
    }

    /**
     * Catat pemakaian fitur oleh user untuk hari ini.
     */
    public function catatPemakaian(User $user, string $jenisFitur): void
    {
        $today = $this->getTodayDate();

        $record = JatahPemakaianAgen::where('user_id', $user->id)
            ->where('jenis_fitur', $jenisFitur)
            ->whereDate('tanggal', $today)
            ->first();

        if (! $record) {
            $record = JatahPemakaianAgen::create([
                'user_id' => $user->id,
                'jenis_fitur' => $jenisFitur,
                'tanggal' => $today,
                'jumlah_pemakaian' => 0,
            ]);
        }

        $record->increment('jumlah_pemakaian');
    }

    /**
     * Hitung sisa jatah fitur untuk user hari ini.
     * Untuk admin mengembalikan nilai integer besar (misal 999).
     */
    public function sisaJatah(User $user, string $jenisFitur): int
    {
        if ($user->isAdmin()) {
            return 999;
        }

        $limit = $this->getLimit($jenisFitur);
        $pemakaian = JatahPemakaianAgen::where('user_id', $user->id)
            ->where('jenis_fitur', $jenisFitur)
            ->whereDate('tanggal', $this->getTodayDate())
            ->value('jumlah_pemakaian') ?? 0;

        return max(0, $limit - $pemakaian);
    }

    /**
     * Mengembalikan ringkasan status jatah seluruh fitur untuk user hari ini.
     *
     * @return array<string, array{label: string, limit: int, terpakai: int, sisa: int}>
     */
    public function daftarSisaJatah(User $user): array
    {
        $limits = config('agen.limits', []);
        $labels = config('agen.feature_labels', []);
        $today = $this->getTodayDate();

        $records = JatahPemakaianAgen::where('user_id', $user->id)
            ->whereDate('tanggal', $today)
            ->pluck('jumlah_pemakaian', 'jenis_fitur')
            ->toArray();

        $isAdmin = $user->isAdmin();
        $result = [];

        foreach ($limits as $fitur => $limit) {
            $terpakai = $records[$fitur] ?? 0;
            $sisa = $isAdmin ? 999 : max(0, $limit - $terpakai);

            $result[$fitur] = [
                'label' => $labels[$fitur] ?? ucwords(str_replace('_', ' ', $fitur)),
                'limit' => $isAdmin ? 999 : $limit,
                'terpakai' => $terpakai,
                'sisa' => $sisa,
                'boleh_pakai' => $isAdmin || ($sisa > 0),
            ];
        }

        return $result;
    }
}
