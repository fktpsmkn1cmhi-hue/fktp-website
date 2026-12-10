<?php

namespace App\Http\Controllers\Public;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Models\Angkatan;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TentangController extends Controller
{
    public function index(Request $request): Response
    {
        $viewer = $request->user();
        $isLoggedIn = $viewer !== null;

        $angkatanOptions = Angkatan::options()->values();
        $defaultAngkatan = $angkatanOptions->first() ?? [
            'id' => 1,
            'angkatan_fktp' => 1,
            'angkatan_sekolah' => 51,
            'tahun' => 2026,
            'label' => 'Angkatan 1 (@51)',
        ];

        $members = User::where(function ($q) {
            $q->whereIn('role', [Role::Pengurus->value, Role::Admin->value])
                ->whereHas('anggotaProfile')
                ->orWhere(function ($sub) {
                    $sub->where('role', Role::Anggota->value)
                        ->whereHas('anggotaProfile', function ($ob) {
                            $ob->where('onboarding_completed', true)->orWhereNull('onboarding_completed');
                        });
                });
        })
            ->with('anggotaProfile')
            ->withCount('portofolios')
            ->orderBy('name')
            ->get()
            ->map(function (User $u) use ($defaultAngkatan, $viewer, $isLoggedIn, $angkatanOptions): array {
                $profile = $u->anggotaProfile;
                $roleVal = is_string($u->role) ? $u->role : $u->role->value;
                $isOwnerOrAdmin = $viewer !== null && ($viewer->id === $u->id || $viewer->isAdmin());

                $isDemisioner = ($profile?->status ?? 'aktif') === 'lengser';
                $isPengurus = $roleVal === Role::Pengurus->value || ($roleVal === Role::Admin->value && $profile !== null);
                $statusKey = $isDemisioner ? 'demisioner' : ($isPengurus ? 'pengurus' : 'anggota');

                $angkatanSekolah = $profile?->angkatan_sekolah
                    ?: (is_numeric($profile?->angkatan) ? (int) $profile->angkatan : $defaultAngkatan['angkatan_sekolah']);
                $matchedOpt = $angkatanOptions->firstWhere('angkatan_sekolah', $angkatanSekolah);
                $angkatanFktp = $profile?->angkatan_fktp ?? ($matchedOpt['angkatan_fktp'] ?? ($angkatanSekolah === 51 ? 1 : null));
                $tahunAngkatan = $profile?->tahun_angkatan ?? ($matchedOpt['tahun'] ?? (2026 + max(0, $angkatanSekolah - 51)));

                $angkatanLabel = $matchedOpt['label']
                    ?? Angkatan::formatLabel($angkatanFktp, $angkatanSekolah);

                $hasEmailKontak = (bool) ($profile?->tampilkan_email ?? true) && ! empty($profile?->email_kontak ?: $u->email);

                // Tamu hanya menerima informasi dasar (foto, nama, jabatan, divisi, angkatan).
                if (! $isLoggedIn) {
                    return [
                        'id' => $u->id,
                        'name' => $u->name ?: '-',
                        'role' => $roleVal,
                        'avatar_url' => $u->avatar_url,
                        'jabatan' => $profile?->jabatan ?: ($isPengurus ? 'Pengurus' : 'Anggota'),
                        'divisi' => trim((string) ($profile?->divisi ?: '')),
                        'status_key' => $statusKey,
                        'is_demisioner' => $isDemisioner,
                        'angkatan' => $angkatanLabel,
                        'angkatan_fktp' => $angkatanFktp,
                        'angkatan_sekolah' => $angkatanSekolah,
                        'has_email_kontak' => $hasEmailKontak,
                        'portofolios_count' => $u->portofolios_count ?? 0,
                        'requires_login' => true,
                    ];
                }

                $showTglLahir = $isOwnerOrAdmin || (bool) ($profile?->tampilkan_tanggal_lahir ?? true);

                return [
                    'id' => $u->id,
                    'name' => $u->name ?: '-',
                    'role' => $roleVal,
                    'avatar_url' => $u->avatar_url,
                    'jabatan' => $profile?->jabatan ?: ($isPengurus ? 'Pengurus' : 'Anggota'),
                    'divisi' => trim((string) ($profile?->divisi ?: '')),
                    'status_key' => $statusKey,
                    'is_demisioner' => $isDemisioner,
                    'kelas' => $profile?->formatted_kelas ?? '-',
                    'jurusan' => $profile?->jurusan ?: '-',
                    'tanggal_lahir_label' => $showTglLahir ? ($profile?->formatted_tanggal_lahir ?? '-') : null,
                    'has_email_kontak' => $hasEmailKontak,
                    'can_view_detail' => true,
                    'angkatan' => $angkatanLabel,
                    'angkatan_fktp' => $angkatanFktp,
                    'angkatan_sekolah' => $angkatanSekolah,
                    'tahun_angkatan' => $tahunAngkatan,
                    'tahun_kelulusan' => $profile?->tahun_kelulusan,
                    'keahlian' => $profile?->keahlian ?: ($profile?->minat_bakat ?: ''),
                    'keahlian_list' => $profile?->keahlian_list ?? [],
                    'portofolios_count' => $u->portofolios_count ?? 0,
                    'requires_login' => false,
                ];
            });

        // Pastikan seluruh angkatan_sekolah yang dimiliki member tersedia di dropdown Angkatan
        $existingSekolah = $angkatanOptions->pluck('angkatan_sekolah')->all();
        $extraOptions = $members
            ->pluck('angkatan_sekolah')
            ->filter()
            ->unique()
            ->reject(fn ($ang) => in_array((int) $ang, $existingSekolah, true))
            ->sort()
            ->values()
            ->map(fn ($ang) => [
                'id' => 10000 + (int) $ang,
                'angkatan_fktp' => (int) $ang === 51 ? 1 : null,
                'angkatan_sekolah' => (int) $ang,
                'tahun' => 2026 + max(0, (int) $ang - 51),
                'tahun_kelulusan' => 2029 + max(0, (int) $ang - 51),
                'label' => Angkatan::formatLabel((int) $ang === 51 ? 1 : null, (int) $ang),
            ]);

        $allAngkatanOptions = $angkatanOptions->concat($extraOptions)->sortBy('angkatan_sekolah')->values()->all();

        $pengurusFromDb = $members
            ->filter(fn (array $m) => in_array($m['role'], [Role::Pengurus->value, Role::Admin->value], true))
            ->values();

        return Inertia::render('Public/Tentang', [
            'pengurusDb' => $pengurusFromDb,
            'anggotaDb' => $members->values(),
            'angkatanOptions' => $allAngkatanOptions,
        ]);
    }
}
