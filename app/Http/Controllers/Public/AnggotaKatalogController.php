<?php

namespace App\Http\Controllers\Public;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Models\AnggotaProfile;
use App\Models\Angkatan;
use App\Models\Jurusan;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AnggotaKatalogController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $statusFilter = trim((string) $request->query('status', ''));
        $angkatanFilter = trim((string) $request->query('angkatan', ''));
        $jurusanFilter = trim((string) $request->query('jurusan', ''));
        $divisiFilter = trim((string) $request->query('divisi', ''));
        $keahlianFilter = trim((string) $request->query('keahlian', ''));
        $sort = trim((string) $request->query('sort', 'terbaru'));

        $query = User::query()
            ->where(function ($q) {
                $q->whereIn('role', [Role::Anggota->value, Role::Pengurus->value])
                    ->orWhere(function ($sub) {
                        $sub->where('role', Role::Admin->value)->whereHas('anggotaProfile');
                    });
            })
            ->whereHas('anggotaProfile', function ($q) {
                $q->where(function ($ob) {
                    $ob->where('onboarding_completed', true)->orWhereNull('onboarding_completed');
                });
            })
            ->with('anggotaProfile')
            ->withCount('portofolios');

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhereHas('anggotaProfile', function ($sub) use ($search) {
                        $sub->where('keahlian', 'like', "%{$search}%")
                            ->orWhere('minat_bakat', 'like', "%{$search}%")
                            ->orWhere('jabatan', 'like', "%{$search}%")
                            ->orWhere('jurusan', 'like', "%{$search}%");
                    });
            });
        }

        if ($statusFilter === 'demisioner') {
            $query->whereHas('anggotaProfile', fn ($q) => $q->where('status', 'lengser'));
        } elseif ($statusFilter === 'pengurus') {
            $query->where(function ($q) {
                $q->where('role', Role::Pengurus->value)
                    ->orWhere(fn ($sub) => $sub->where('role', Role::Admin->value)->whereHas('anggotaProfile'));
            })->whereHas('anggotaProfile', fn ($q) => $q->where('status', '!=', 'lengser'));
        } elseif ($statusFilter === 'anggota') {
            $query->where('role', Role::Anggota->value)
                ->whereHas('anggotaProfile', fn ($q) => $q->where('status', '!=', 'lengser'));
        }

        if ($angkatanFilter !== '') {
            $query->whereHas('anggotaProfile', function ($q) use ($angkatanFilter) {
                if (is_numeric($angkatanFilter)) {
                    $q->where('angkatan_sekolah', (int) $angkatanFilter)
                        ->orWhere('angkatan_fktp', (int) $angkatanFilter);
                } else {
                    $q->where('angkatan', 'like', "%{$angkatanFilter}%");
                }
            });
        }

        if ($jurusanFilter !== '') {
            $query->whereHas('anggotaProfile', fn ($q) => $q->where('jurusan', 'like', "%{$jurusanFilter}%"));
        }

        if ($divisiFilter !== '') {
            $query->whereHas('anggotaProfile', fn ($q) => $q->whereRaw('LOWER(divisi) = ?', [strtolower($divisiFilter)]));
        }

        if ($keahlianFilter !== '') {
            $query->whereHas('anggotaProfile', function ($q) use ($keahlianFilter) {
                $q->where('keahlian', 'like', "%{$keahlianFilter}%")
                    ->orWhere('minat_bakat', 'like', "%{$keahlianFilter}%");
            });
        }

        match ($sort) {
            'nama_asc' => $query->orderBy('name', 'asc'),
            'nama_desc' => $query->orderBy('name', 'desc'),
            'portofolio_desc' => $query->orderByDesc('portofolios_count')->orderBy('name', 'asc'),
            default => $query->latest(),
        };

        $viewer = $request->user();
        $isLoggedIn = $viewer !== null;

        $members = $query->paginate(12)->withQueryString()->through(function (User $u) use ($viewer, $isLoggedIn): array {
            $profile = $u->anggotaProfile;
            $roleVal = is_string($u->role) ? $u->role : $u->role->value;
            $isOwnerOrAdmin = $viewer !== null && ($viewer->id === $u->id || $viewer->isAdmin());

            $isDemisioner = ($profile?->status ?? 'aktif') === 'lengser';
            $isPengurus = $roleVal === Role::Pengurus->value || ($roleVal === Role::Admin->value && $profile !== null);

            $statusKey = $isDemisioner ? 'demisioner' : ($isPengurus ? 'pengurus' : 'anggota');
            $jabatan = $profile?->jabatan ?: ($isPengurus ? 'Pengurus' : 'Anggota');
            $divisi = $isPengurus ? ($profile?->divisi ?: null) : null;

            $angkatanLabel = $profile?->formatted_angkatan !== '-'
                ? ($profile?->formatted_angkatan ?? '-')
                : ($profile?->angkatan_sekolah
                    ? Angkatan::formatLabel($profile?->angkatan_fktp, $profile?->angkatan_sekolah)
                    : ($profile?->angkatan ?: '-'));

            $hasEmailKontak = (bool) ($profile?->tampilkan_email ?? true) && ! empty($profile?->email_kontak ?: $u->email);

            // TAMU (belum login): HANYA data dasar — foto, nama, jabatan, angkatan, ikon email (tanpa alamat), jumlah portofolio.
            // Kelas, jurusan, tanggal lahir, bio, keahlian, dan email kontak TIDAK PERNAH dikirim ke browser tamu.
            if (! $isLoggedIn) {
                return [
                    'id' => $u->id,
                    'name' => $u->name ?: '-',
                    'avatar_url' => $u->avatar_url,
                    'jabatan' => $jabatan,
                    'divisi' => $divisi,
                    'status_key' => $statusKey,
                    'is_demisioner' => $isDemisioner,
                    'angkatan' => $angkatanLabel,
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
                'jabatan' => $jabatan,
                'divisi' => $divisi,
                'status_key' => $statusKey,
                'is_demisioner' => $isDemisioner,
                'kelas' => $profile?->formatted_kelas ?? '-',
                'jurusan' => $profile?->jurusan ?: '-',
                'angkatan' => $angkatanLabel,
                'angkatan_fktp' => $profile?->angkatan_fktp,
                'angkatan_sekolah' => $profile?->angkatan_sekolah,
                'tahun_kelulusan' => $profile?->tahun_kelulusan,
                'tanggal_lahir_label' => $showTglLahir ? ($profile?->formatted_tanggal_lahir ?? '-') : null,
                'has_email_kontak' => $hasEmailKontak,
                'can_view_detail' => true,
                'keahlian_list' => $profile?->keahlian_list ?? [],
                'portofolios_count' => $u->portofolios_count ?? 0,
                'requires_login' => false,
            ];
        });

        $keahlianOptions = AnggotaProfile::query()
            ->where(function ($ob) {
                $ob->where('onboarding_completed', true)->orWhereNull('onboarding_completed');
            })
            ->whereNotNull('keahlian')
            ->pluck('keahlian')
            ->flatMap(fn (string $raw) => collect(explode(',', $raw))->map(fn (string $s) => trim($s)))
            ->filter()
            ->unique()
            ->sort()
            ->values();

        return Inertia::render('Public/Anggota/Index', [
            'members' => $members,
            'filters' => [
                'search' => $search,
                'status' => $statusFilter,
                'angkatan' => $angkatanFilter,
                'jurusan' => $jurusanFilter,
                'divisi' => $divisiFilter,
                'keahlian' => $keahlianFilter,
                'sort' => $sort,
            ],
            'angkatanOptions' => Angkatan::options()->values(),
            'jurusanOptions' => Jurusan::options()->values(),
            'divisiOptions' => ['Inti', 'Pendidikan', 'Humas', 'Media', 'Acara'],
            'keahlianOptions' => $keahlianOptions,
        ]);
    }
}
