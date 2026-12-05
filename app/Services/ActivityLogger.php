<?php

namespace App\Services;

use App\Models\AktivitasSistem;
use App\Models\NotifikasiAdmin;
use App\Models\User;
use Illuminate\Support\Facades\Auth;

class ActivityLogger
{
    /**
     * Catat riwayat aktivitas sistem.
     */
    public static function log(
        string $modul,
        string $aksi,
        string $deskripsi,
        ?User $user = null,
        ?array $metadata = null
    ): AktivitasSistem {
        $actor = $user ?? Auth::user();

        return AktivitasSistem::create([
            'user_id' => $actor?->id,
            'modul' => $modul,
            'aksi' => $aksi,
            'deskripsi' => $deskripsi,
            'metadata' => $metadata,
        ]);
    }

    /**
     * Kirimkan pemberitahuan/notifikasi untuk admin sistem.
     */
    public static function notifyAdmin(
        string $judul,
        string $pesan,
        string $tipe = 'info',
        ?string $tautan = null,
        ?User $user = null
    ): NotifikasiAdmin {
        $actor = $user ?? Auth::user();

        return NotifikasiAdmin::create([
            'user_id' => $actor?->id,
            'judul' => $judul,
            'pesan' => $pesan,
            'tipe' => $tipe,
            'tautan' => $tautan,
            'is_read' => false,
        ]);
    }
}
