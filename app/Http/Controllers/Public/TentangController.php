<?php

namespace App\Http\Controllers\Public;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Models\Angkatan;
use App\Models\User;
use Inertia\Inertia;
use Inertia\Response;

class TentangController extends Controller
{
    public function index(): Response
    {
        $angkatanOptions = Angkatan::options()->values()->all();
        $defaultAngkatan = $angkatanOptions[0] ?? [
            'id' => 1,
            'angkatan_fktp' => 1,
            'angkatan_sekolah' => 51,
            'tahun' => 2026,
            'label' => 'Angkatan 1 (@51)',
        ];

        $members = User::where(function ($q) {
            $q->whereIn('role', [Role::Pengurus->value, Role::Anggota->value])
                ->orWhere(function ($sub) {
                    $sub->where('role', Role::Admin->value)
                        ->whereHas('anggotaProfile');
                });
        })
            ->with('anggotaProfile')
            ->withCount('portofolios')
            ->orderBy('name')
            ->get()
            ->map(function (User $u) use ($defaultAngkatan): array {
                $profile = $u->anggotaProfile;
                $roleVal = is_string($u->role) ? $u->role : $u->role->value;

                $angkatanFktp = $profile?->angkatan_fktp ?? $defaultAngkatan['angkatan_fktp'];
                $angkatanSekolah = $profile?->angkatan_sekolah ?? $defaultAngkatan['angkatan_sekolah'];
                $tahunAngkatan = $profile?->tahun_angkatan ?? $defaultAngkatan['tahun'];
                $angkatanLabel = $profile?->formatted_angkatan !== '-'
                    ? ($profile?->formatted_angkatan ?? $defaultAngkatan['label'])
                    : Angkatan::formatLabel($angkatanFktp, $angkatanSekolah);

                return [
                    'id' => $u->id,
                    'name' => $u->name ?: '-',
                    'role' => $roleVal,
                    'avatar_url' => $u->avatar_url,
                    'jabatan' => $profile?->jabatan ?: ($roleVal === 'pengurus' ? 'Pengurus' : 'Anggota'),
                    'divisi' => $profile?->divisi ?: 'Pendidikan',
                    'kelas' => $profile?->formatted_kelas ?? '-',
                    'jurusan' => $profile?->jurusan ?: '-',
                    'tanggal_lahir' => $profile?->tanggal_lahir?->format('Y-m-d'),
                    'tanggal_lahir_label' => $profile?->formatted_tanggal_lahir ?? '-',
                    'angkatan' => $angkatanLabel,
                    'angkatan_fktp' => $angkatanFktp,
                    'angkatan_sekolah' => $angkatanSekolah,
                    'tahun_angkatan' => $tahunAngkatan,
                    'tahun_kelulusan' => $profile?->tahun_kelulusan,
                    'keahlian' => $profile?->keahlian ?: ($profile?->minat_bakat ?: ''),
                    'keahlian_list' => $profile?->keahlian_list ?? [],
                    'portofolios_count' => $u->portofolios_count ?? 0,
                ];
            });

        $pengurusFromDb = $members
            ->filter(fn (array $m) => in_array($m['role'], [Role::Pengurus->value, Role::Admin->value], true))
            ->values();

        return Inertia::render('Public/Tentang', [
            'pengurusDb' => $pengurusFromDb,
            'anggotaDb' => $members->values(),
            'angkatanOptions' => $angkatanOptions,
        ]);
    }
}
