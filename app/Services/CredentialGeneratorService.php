<?php

namespace App\Services;

use App\Models\PendaftaranCalonAnggota;
use App\Models\User;
use Illuminate\Support\Str;

class CredentialGeneratorService
{
    /**
     * Generate username unik berbasis nama siswa.
     */
    public static function generateUsername(string $namaLengkap): string
    {
        // Ambil kata pertama atau inisial
        $parts = explode(' ', trim($namaLengkap));
        $firstName = Str::lower(preg_replace('/[^a-zA-Z0-9]/', '', $parts[0] ?? 'anggota'));

        if (strlen($firstName) < 3) {
            $firstName = 'fktp'.$firstName;
        }

        $random = rand(100, 999);
        $candidate = $firstName.$random;

        while (
            User::where('username', $candidate)->exists() ||
            PendaftaranCalonAnggota::where('username_otomatis', $candidate)->exists()
        ) {
            $candidate = $firstName.rand(1000, 9999);
        }

        return $candidate;
    }

    /**
     * Generate password awal yang mudah dibaca & dibagikan.
     */
    public static function generatePassword(): string
    {
        // Format: fktp + 4 angka acak (contoh: fktp4821)
        return 'fktp'.rand(1000, 9999);
    }
}
