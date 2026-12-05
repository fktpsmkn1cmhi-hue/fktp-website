<?php

namespace App\Http\Controllers\Public;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Models\Angkatan;
use App\Models\Berita;
use App\Models\Kegiatan;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicSearchController extends Controller
{
    /**
     * Pencarian cepat publik (Ctrl+K): hanya mengembalikan data publik yang aman.
     * Data privat (tanggal lahir, email, no_hp, berita internal, draft) tidak pernah dikirim.
     */
    public function __invoke(Request $request): JsonResponse
    {
        $q = trim((string) $request->query('q', ''));
        if (mb_strlen($q) < 2) {
            return response()->json([
                'anggota' => [],
                'berita' => [],
                'kegiatan' => [],
            ]);
        }

        $like = '%'.$q.'%';

        $anggota = User::query()
            ->whereIn('role', [Role::Anggota->value, Role::Pengurus->value, Role::Admin->value])
            ->whereHas('anggotaProfile', function ($sub) {
                $sub->where('onboarding_completed', true);
            })
            ->where(function ($sub) use ($like) {
                $sub->where('name', 'like', $like)
                    ->orWhereHas('anggotaProfile', function ($p) use ($like) {
                        $p->where('keahlian', 'like', $like)
                            ->orWhere('divisi', 'like', $like)
                            ->orWhere('jabatan', 'like', $like)
                            ->orWhere('jurusan', 'like', $like);
                    });
            })
            ->with('anggotaProfile')
            ->orderBy('name')
            ->take(5)
            ->get()
            ->map(function (User $u) {
                $profile = $u->anggotaProfile;

                return [
                    'id' => $u->id,
                    'name' => $u->name,
                    'avatar_url' => $u->avatar_url,
                    'jabatan' => $profile?->jabatan ?: 'Anggota',
                    'divisi' => $profile?->divisi,
                    'angkatan' => Angkatan::formatLabel($profile?->angkatan_fktp, $profile?->angkatan_sekolah),
                    'url' => route('anggota.katalog', ['search' => $u->name]),
                ];
            })
            ->values();

        $berita = Berita::query()
            ->with('kategori')
            ->where('is_published', true)
            ->publicOnly()
            ->where(function ($sub) use ($like) {
                $sub->where('judul', 'like', $like)
                    ->orWhere('ringkasan', 'like', $like);
            })
            ->latest('published_at')
            ->take(5)
            ->get()
            ->map(fn (Berita $b) => [
                'id' => $b->id,
                'judul' => $b->judul,
                'kategori' => $b->kategori?->nama ?? 'Berita',
                'url' => route('berita.show', $b->slug),
            ])
            ->values();

        $kegiatan = Kegiatan::query()
            ->with('kategori')
            ->where('is_public', true)
            ->where(function ($sub) use ($like) {
                $sub->where('nama_kegiatan', 'like', $like)
                    ->orWhere('deskripsi', 'like', $like)
                    ->orWhere('lokasi', 'like', $like);
            })
            ->latest('tanggal_mulai')
            ->take(5)
            ->get()
            ->map(fn (Kegiatan $k) => [
                'id' => $k->id,
                'nama_kegiatan' => $k->nama_kegiatan,
                'kategori' => $k->kategori?->nama ?? 'Kegiatan',
                'lokasi' => $k->lokasi,
                'tanggal' => $k->tanggal_mulai,
                'url' => route('kegiatan.index', ['search' => $k->nama_kegiatan]),
            ])
            ->values();

        return response()->json([
            'anggota' => $anggota,
            'berita' => $berita,
            'kegiatan' => $kegiatan,
        ]);
    }
}
