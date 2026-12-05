<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Http\Requests\PortofolioStoreRequest;
use App\Http\Requests\ProfilAnggotaUpdateRequest;
use App\Models\Angkatan;
use App\Models\Jurusan;
use App\Models\Portofolio;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class ProfilAnggotaController extends Controller
{
    public function requestVerification(Request $request): RedirectResponse
    {
        $user = $request->user();

        if ($user->isVerifiedByAdmin()) {
            return back()->with('success', 'Akun Anda sudah terverifikasi.');
        }

        if ($user->verification_requested_at === null) {
            $user->verification_requested_at = now();
            $user->save();
        }

        return back()->with('success', 'Permintaan verifikasi berhasil dikirim. Admin akan meninjau akun Anda.');
    }

    public function show(Request $request, User $user): Response
    {
        $user->load(['anggotaProfile'])->loadCount('portofolios');

        $viewer = $request->user();
        $isOwner = $viewer !== null && $viewer->id === $user->id;
        $canViewPortfolio = $viewer !== null && $viewer->isVerifiedByAdmin();

        $angkatanOptions = Angkatan::options()->values();
        $profile = $user->anggotaProfile;

        $matchedAngkatan = $angkatanOptions->first(function (array $opt) use ($profile): bool {
            return $profile
                && $opt['angkatan_fktp'] === $profile->angkatan_fktp
                && $opt['tahun'] === $profile->tahun_angkatan;
        }) ?? $angkatanOptions->first();

        return Inertia::render('Public/Profil/Show', [
            'profil' => [
                'id' => $user->id,
                'name' => $user->name ?: '-',
                'role' => is_string($user->role) ? $user->role : $user->role->value,
                'avatar_url' => $user->avatar_url,
                'no_hp' => $isOwner ? $user->no_hp : null,
                'is_verified' => $user->isVerifiedByAdmin(),
                'jabatan' => $profile?->jabatan ?: '-',
                'divisi' => $profile?->divisi ?: 'Pendidikan',
                'kelas' => $profile?->formatted_kelas ?? '-',
                'jurusan' => $profile?->jurusan ?: '-',
                'tanggal_lahir' => $profile?->tanggal_lahir?->format('Y-m-d') ?? '',
                'tanggal_lahir_label' => $profile?->formatted_tanggal_lahir ?? '-',
                'angkatan' => $profile?->formatted_angkatan ?? '-',
                'angkatan_id' => $matchedAngkatan['id'] ?? null,
                'angkatan_fktp' => $profile?->angkatan_fktp,
                'angkatan_sekolah' => $profile?->angkatan_sekolah,
                'tahun_angkatan' => $profile?->tahun_angkatan,
                'tahun_kelulusan' => $profile?->tahun_kelulusan,
                'keahlian' => $profile?->keahlian ?: ($profile?->minat_bakat ?: ''),
                'keahlian_list' => $profile?->keahlian_list ?? [],
                'portofolios_count' => $user->portofolios_count,
            ],
            'isOwner' => $isOwner,
            'canViewPortfolio' => $canViewPortfolio,
            'validDivisi' => ProfilAnggotaUpdateRequest::VALID_DIVISI,
            'validAngkatan' => $angkatanOptions->all(),
            'validJurusan' => Jurusan::options()->values()->all(),
        ]);
    }

    public function updateProfile(ProfilAnggotaUpdateRequest $request, User $user): RedirectResponse
    {
        if ($request->user()->id !== $user->id) {
            abort(403, 'Anda hanya dapat mengedit profil Anda sendiri.');
        }

        $validated = $request->validated();
        $angkatan = Angkatan::findOrFail($validated['angkatan_id']);

        $user->name = strip_tags(trim($validated['name']));
        if (array_key_exists('no_hp', $validated)) {
            $user->no_hp = $validated['no_hp'] ? trim($validated['no_hp']) : null;
        }

        if ($request->hasFile('foto')) {
            if ($user->avatar_url && str_starts_with($user->avatar_url, '/storage/avatars/')) {
                $oldPath = str_replace('/storage/', '', $user->avatar_url);
                Storage::disk('public')->delete($oldPath);
            }

            $storedPath = $request->file('foto')->store('avatars', 'public');
            $user->avatar_url = '/storage/'.$storedPath;
        }

        $user->save();

        $normalizedKeahlian = collect(explode(',', (string) $validated['keahlian']))
            ->map(fn (string $item) => strip_tags(trim($item)))
            ->filter()
            ->take(5)
            ->implode(', ');

        $user->anggotaProfile()->updateOrCreate(
            ['user_id' => $user->id],
            [
                'kelas' => strip_tags(trim($validated['kelas'])),
                'jurusan' => strip_tags(trim($validated['jurusan'])),
                'jabatan' => strip_tags(trim($validated['jabatan'])),
                'tanggal_lahir' => $validated['tanggal_lahir'],
                'divisi' => $validated['divisi'] ?? ($user->anggotaProfile?->divisi ?? 'Pendidikan'),
                'angkatan' => $angkatan->label,
                'angkatan_fktp' => $angkatan->angkatan_fktp,
                'angkatan_sekolah' => $angkatan->angkatan_sekolah,
                'tahun_angkatan' => $angkatan->tahun,
                'tahun_kelulusan' => ! empty($validated['tahun_kelulusan']) ? (int) $validated['tahun_kelulusan'] : ($angkatan->tahun_kelulusan ?? ($angkatan->tahun + 3)),
                'keahlian' => $normalizedKeahlian,
            ]
        );

        return back()->with('success', 'Profil Anda berhasil diperbarui.');
    }

    public function portofolio(Request $request, User $user): Response
    {
        $user->load(['anggotaProfile', 'portofolios' => fn ($q) => $q->latest()]);

        $viewer = $request->user();
        $isOwner = $viewer !== null && $viewer->id === $user->id;
        $profile = $user->anggotaProfile;

        return Inertia::render('Public/Profil/Portofolio', [
            'profil' => [
                'id' => $user->id,
                'name' => $user->name ?: '-',
                'avatar_url' => $user->avatar_url,
                'jabatan' => $profile?->jabatan ?: '-',
                'divisi' => $profile?->divisi ?: 'Pendidikan',
                'angkatan' => $profile?->formatted_angkatan ?? '-',
                'keahlian' => $profile?->keahlian ?: ($profile?->minat_bakat ?: ''),
            ],
            'portofolios' => $user->portofolios->map(fn (Portofolio $p) => [
                'id' => $p->id,
                'judul' => $p->judul,
                'deskripsi' => $p->deskripsi,
                'kategori' => $p->kategori,
                'file_name' => $p->file_name,
                'mime_type' => $p->mime_type,
                'file_size' => $p->file_size,
                'is_pdf' => $p->isPdf(),
                'is_image' => $p->isImage(),
                'tautan_eksternal' => $p->tautan_eksternal,
                'tanggal_karya' => $p->tanggal_karya?->format('Y-m-d'),
                'file_url' => route('portofolio.file', $p->id),
                'created_at' => $p->created_at?->toISOString(),
            ]),
            'isOwner' => $isOwner,
        ]);
    }

    public function storePortofolio(PortofolioStoreRequest $request, User $user): RedirectResponse
    {
        Gate::authorize('createFor', [Portofolio::class, $user]);

        $validated = $request->validated();
        $file = $request->file('file_portofolio');
        $storedPath = $file->store("portofolios/{$user->id}", 'local');

        Portofolio::create([
            'user_id' => $user->id,
            'judul' => strip_tags(trim($validated['judul'])),
            'deskripsi' => strip_tags(trim($validated['deskripsi'])),
            'kategori' => strip_tags(trim($validated['kategori'])),
            'file_path' => $storedPath,
            'file_name' => $file->getClientOriginalName(),
            'mime_type' => $file->getMimeType() ?? 'application/octet-stream',
            'file_size' => $file->getSize() ?? 0,
            'tautan_eksternal' => $validated['tautan_eksternal'] ?? null,
            'tanggal_karya' => $validated['tanggal_karya'] ?? null,
        ]);

        return back()->with('success', 'Karya portofolio berhasil ditambahkan.');
    }

    public function updatePortofolio(PortofolioStoreRequest $request, Portofolio $portofolio): RedirectResponse
    {
        Gate::authorize('update', $portofolio);

        $validated = $request->validated();

        $portofolio->judul = strip_tags(trim($validated['judul']));
        $portofolio->deskripsi = strip_tags(trim($validated['deskripsi']));
        $portofolio->kategori = strip_tags(trim($validated['kategori']));
        $portofolio->tautan_eksternal = $validated['tautan_eksternal'] ?? null;
        $portofolio->tanggal_karya = $validated['tanggal_karya'] ?? null;

        if ($request->hasFile('file_portofolio')) {
            if ($portofolio->file_path && Storage::disk('local')->exists($portofolio->file_path)) {
                Storage::disk('local')->delete($portofolio->file_path);
            }

            $file = $request->file('file_portofolio');
            $storedPath = $file->store("portofolios/{$portofolio->user_id}", 'local');
            $portofolio->file_path = $storedPath;
            $portofolio->file_name = $file->getClientOriginalName();
            $portofolio->mime_type = $file->getMimeType() ?? 'application/octet-stream';
            $portofolio->file_size = $file->getSize() ?? 0;
        }

        $portofolio->save();

        return back()->with('success', 'Karya portofolio berhasil diperbarui.');
    }

    public function destroyPortofolio(Portofolio $portofolio): RedirectResponse
    {
        Gate::authorize('delete', $portofolio);

        $portofolio->delete();

        return back()->with('success', 'Karya portofolio berhasil dihapus.');
    }

    public function serveFile(Request $request, Portofolio $portofolio): BinaryFileResponse
    {
        Gate::authorize('view', $portofolio);

        if (! Storage::disk('local')->exists($portofolio->file_path)) {
            abort(404, 'Berkas portofolio tidak ditemukan.');
        }

        $fullPath = Storage::disk('local')->path($portofolio->file_path);

        return response()->file($fullPath, [
            'Content-Type' => $portofolio->mime_type,
            'Content-Disposition' => 'inline; filename="'.addslashes(basename($portofolio->file_name)).'"',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store, max-age=0',
        ]);
    }
}
