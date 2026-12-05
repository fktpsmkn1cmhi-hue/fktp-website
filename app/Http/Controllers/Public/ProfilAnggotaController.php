<?php

namespace App\Http\Controllers\Public;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Http\Requests\PortofolioStoreRequest;
use App\Http\Requests\ProfilAnggotaUpdateRequest;
use App\Models\Angkatan;
use App\Models\Jurusan;
use App\Models\Portofolio;
use App\Models\ProfileChangeRequest;
use App\Models\User;
use Closure;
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

        $validated = $request->validate([
            'alasan' => ['required', 'string', 'min:10', 'max:500'],
        ], [
            'alasan.required' => 'Alasan melihat portofolio wajib diisi.',
            'alasan.min' => 'Alasan minimal 10 karakter agar Admin dapat meninjau tujuan Anda.',
            'alasan.max' => 'Alasan maksimal 500 karakter.',
        ]);

        $user->verification_reason = strip_tags(trim($validated['alasan']));
        if ($user->verification_requested_at === null) {
            $user->verification_requested_at = now();
        }
        $user->save();

        return back()->with('success', 'Permintaan verifikasi beserta alasan Anda berhasil dikirim. Admin akan segera meninjau akun Anda.');
    }

    public function completeOnboarding(Request $request): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'tanggal_lahir' => ['required', 'date', 'before_or_equal:today'],
            'kelas' => ['required', 'string', 'in:A,B,C'],
            'foto' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'keahlian' => [
                'required',
                'string',
                'max:300',
                function (string $attribute, mixed $value, Closure $fail): void {
                    $items = collect(explode(',', (string) $value))
                        ->map(fn (string $item) => trim($item))
                        ->filter()
                        ->values();

                    if ($items->count() < 3) {
                        $fail('Keahlian utama minimal 3 item (pisahkan dengan koma).');
                    } elseif ($items->count() > 5) {
                        $fail('Keahlian utama maksimal 5 item (pisahkan dengan koma).');
                    }
                },
            ],
        ], [
            'tanggal_lahir.required' => 'Tanggal lahir wajib diisi.',
            'tanggal_lahir.date' => 'Tanggal lahir harus berupa tanggal yang valid.',
            'tanggal_lahir.before_or_equal' => 'Tanggal lahir tidak boleh di masa depan.',
            'kelas.required' => 'Kelas wajib dipilih.',
            'kelas.in' => 'Pilihan kelas harus A, B, atau C.',
            'keahlian.required' => 'Keahlian utama wajib diisi (minimal 3, maksimal 5).',
            'foto.image' => 'Foto profil harus berupa gambar.',
            'foto.mimes' => 'Format foto harus JPG, PNG, atau WEBP.',
            'foto.max' => 'Ukuran foto maksimal 2 MB.',
        ]);

        if ($request->hasFile('foto')) {
            if ($user->avatar_url && str_starts_with($user->avatar_url, '/storage/')) {
                $old = substr($user->avatar_url, strlen('/storage/'));
                if ($old !== '' && Storage::disk('public')->exists($old)) {
                    Storage::disk('public')->delete($old);
                }
            }
            $stored = $request->file('foto')->store('avatars', 'public');
            $user->avatar_url = '/storage/'.$stored;
            $user->save();
        }

        $normalizedKeahlian = collect(explode(',', (string) $validated['keahlian']))
            ->map(fn (string $item) => strip_tags(trim($item)))
            ->filter()
            ->take(5)
            ->implode(', ');

        $user->anggotaProfile()->updateOrCreate(
            ['user_id' => $user->id],
            [
                'tanggal_lahir' => $validated['tanggal_lahir'],
                'kelas' => $validated['kelas'],
                'keahlian' => $normalizedKeahlian,
                'onboarding_completed' => true,
            ]
        );

        return back()->with('success', 'Data diri berhasil dilengkapi! Profil Anda kini tampil di katalog Anggota FKTP.');
    }

    public function show(Request $request, User $user): Response
    {
        $user->load(['anggotaProfile', 'portofolios' => fn ($q) => $q->latest()])->loadCount('portofolios');

        $viewer = $request->user();
        $isOwner = $viewer !== null && $viewer->id === $user->id;
        $isAdmin = $viewer !== null && $viewer->isAdmin();
        $canViewPortfolio = $isOwner || ($viewer !== null && $viewer->isVerifiedByAdmin());

        $angkatanOptions = Angkatan::options()->values();
        $profile = $user->anggotaProfile;
        $roleVal = is_string($user->role) ? $user->role : $user->role->value;
        $isDemisioner = ($profile?->status ?? 'aktif') === 'lengser';
        $isPengurus = $roleVal === Role::Pengurus->value || ($roleVal === Role::Admin->value && $profile !== null);
        $statusKey = $isDemisioner ? 'demisioner' : ($isPengurus ? 'pengurus' : 'anggota');

        $matchedAngkatan = $angkatanOptions->first(function (array $opt) use ($profile): bool {
            return $profile
                && $opt['angkatan_fktp'] === $profile->angkatan_fktp
                && $opt['tahun'] === $profile->tahun_angkatan;
        }) ?? $angkatanOptions->first();

        $pendingChangeRequests = ($isOwner || $isAdmin)
            ? ProfileChangeRequest::where('user_id', $user->id)
                ->where('status', 'pending')
                ->latest()
                ->get(['id', 'target_type', 'action', 'target_id', 'reason', 'created_at'])
                ->map(fn (ProfileChangeRequest $r) => [
                    'id' => $r->id,
                    'target_type' => $r->target_type,
                    'action' => $r->action,
                    'target_id' => $r->target_id,
                    'reason' => $r->reason,
                    'created_at' => $r->created_at?->diffForHumans(),
                ])
            : [];

        return Inertia::render('Public/Profil/Show', [
            'profil' => [
                'id' => $user->id,
                'name' => $user->name ?: '-',
                'role' => $roleVal,
                'avatar_url' => $user->avatar_url,
                'no_hp' => ($isOwner || $isAdmin) ? $user->no_hp : null,
                'is_verified' => $user->isVerifiedByAdmin(),
                'status' => $profile?->status ?: 'aktif',
                'status_key' => $statusKey,
                'is_demisioner' => $isDemisioner,
                'jabatan' => $profile?->jabatan ?: ($isPengurus ? 'Pengurus' : 'Anggota'),
                'divisi' => $isPengurus ? ($profile?->divisi ?: 'Pendidikan') : null,
                'kelas' => $profile?->formatted_kelas ?? '-',
                'kelas_raw' => $profile?->kelas ?: 'A',
                'jurusan' => $profile?->jurusan ?: '-',
                'tanggal_lahir' => $profile?->tanggal_lahir?->format('Y-m-d') ?? '',
                'tanggal_lahir_label' => $profile?->formatted_tanggal_lahir ?? '-',
                'angkatan' => $profile?->formatted_angkatan ?? '-',
                'angkatan_id' => $matchedAngkatan['id'] ?? null,
                'angkatan_fktp' => $profile?->angkatan_fktp,
                'angkatan_sekolah' => $profile?->angkatan_sekolah,
                'tahun_angkatan' => $profile?->tahun_angkatan,
                'tahun_kelulusan' => $profile?->tahun_kelulusan,
                'bio' => $profile?->bio ?: '',
                'pengalaman' => $profile?->pengalaman ?: '',
                'keahlian' => $profile?->keahlian ?: ($profile?->minat_bakat ?: ''),
                'keahlian_list' => $profile?->keahlian_list ?? [],
                'portofolios_count' => $user->portofolios_count,
            ],
            'portofolios' => $user->portofolios->map(fn (Portofolio $p) => $this->mapPortofolio($p)),
            'pendingChangeRequests' => $pendingChangeRequests,
            'isOwner' => $isOwner,
            'isAdmin' => $isAdmin,
            'canViewPortfolio' => $canViewPortfolio,
            'validDivisi' => ProfilAnggotaUpdateRequest::VALID_DIVISI,
            'validAngkatan' => $angkatanOptions->all(),
            'validJurusan' => Jurusan::options()->values()->all(),
        ]);
    }

    public function updateProfile(ProfilAnggotaUpdateRequest $request, User $user): RedirectResponse
    {
        $actor = $request->user();
        $isAdmin = $actor->isAdmin();

        if ($actor->id !== $user->id && ! $isAdmin) {
            abort(403, 'Anda hanya dapat mengedit profil Anda sendiri.');
        }

        $validated = $request->validated();

        $normalizedKeahlian = collect(explode(',', (string) $validated['keahlian']))
            ->map(fn (string $item) => strip_tags(trim($item)))
            ->filter()
            ->take(5)
            ->implode(', ');

        $newAvatarUrl = null;
        if ($request->hasFile('foto')) {
            if ($isAdmin && $user->avatar_url && str_starts_with($user->avatar_url, '/storage/avatars/')) {
                $oldPath = str_replace('/storage/', '', $user->avatar_url);
                Storage::disk('public')->delete($oldPath);
            }

            $storedPath = $request->file('foto')->store('avatars', 'public');
            $newAvatarUrl = '/storage/'.$storedPath;
        }

        // Anggota & Pengurus non-Admin: perubahan profil & keahlian memerlukan izin Admin
        // Jabatan, status, divisi, dan angkatan tidak boleh diubah oleh non-Admin
        if (! $isAdmin) {
            ProfileChangeRequest::create([
                'user_id' => $user->id,
                'target_type' => 'profil',
                'action' => 'update',
                'payload' => array_filter([
                    'name' => strip_tags(trim($validated['name'])),
                    'no_hp' => array_key_exists('no_hp', $validated) && $validated['no_hp'] ? trim($validated['no_hp']) : null,
                    'avatar_url' => $newAvatarUrl,
                    'kelas' => strip_tags(trim($validated['kelas'])),
                    'jurusan' => strip_tags(trim($validated['jurusan'])),
                    'tanggal_lahir' => $validated['tanggal_lahir'],
                    'tahun_kelulusan' => ! empty($validated['tahun_kelulusan']) ? (int) $validated['tahun_kelulusan'] : $user->anggotaProfile?->tahun_kelulusan,
                    'bio' => isset($validated['bio']) ? strip_tags(trim($validated['bio'])) : '',
                    'pengalaman' => isset($validated['pengalaman']) ? strip_tags(trim($validated['pengalaman'])) : '',
                    'keahlian' => $normalizedKeahlian,
                ], fn ($v) => $v !== null),
                'reason' => ! empty($validated['reason']) ? strip_tags(trim($validated['reason'])) : 'Pengajuan pembaruan data profil & keahlian.',
                'status' => 'pending',
            ]);

            return back()->with('success', 'Pengajuan perubahan profil & keahlian berhasil dikirim. Perubahan akan tampil setelah disetujui Admin.');
        }

        // Admin: dapat mengubah semua data secara langsung (termasuk jabatan, status, divisi, angkatan)
        $angkatan = ! empty($validated['angkatan_id']) ? Angkatan::find($validated['angkatan_id']) : null;
        $jabatan = ! empty($validated['jabatan']) ? strip_tags(trim($validated['jabatan'])) : ($user->anggotaProfile?->jabatan ?? 'Anggota');
        $divisi = $validated['divisi'] ?? ($user->anggotaProfile?->divisi ?? 'Pendidikan');

        $isKoangJabatan = str_contains(strtolower($jabatan), 'koang') || str_contains(strtolower($jabatan), 'koordinator angkatan');
        if ($isKoangJabatan) {
            $angSekolah = $angkatan?->angkatan_sekolah ?? $user->anggotaProfile?->angkatan_sekolah;
            if (strtolower((string) $divisi) !== 'inti' || (int) $angSekolah !== 51) {
                return back()->withErrors(['jabatan' => 'Jabatan Koordinator Angkatan (Koang) hanya diperbolehkan untuk Divisi Inti Angkatan 1 (@51).'])->withInput();
            }
        }

        $user->name = strip_tags(trim($validated['name']));
        if (array_key_exists('no_hp', $validated)) {
            $user->no_hp = $validated['no_hp'] ? trim($validated['no_hp']) : null;
        }
        if ($newAvatarUrl) {
            $user->avatar_url = $newAvatarUrl;
        } elseif ($request->boolean('hapus_foto')) {
            if ($user->avatar_url && str_starts_with($user->avatar_url, '/storage/')) {
                $oldPath = substr($user->avatar_url, strlen('/storage/'));
                if ($oldPath !== '' && Storage::disk('public')->exists($oldPath)) {
                    Storage::disk('public')->delete($oldPath);
                }
            }
            $user->avatar_url = null;
        }
        $user->save();

        $profileData = [
            'kelas' => strip_tags(trim($validated['kelas'])),
            'jurusan' => strip_tags(trim($validated['jurusan'])),
            'jabatan' => $jabatan,
            'status' => $validated['status'] ?? ($user->anggotaProfile?->status ?? 'aktif'),
            'tanggal_lahir' => $validated['tanggal_lahir'],
            'divisi' => $divisi,
            'bio' => isset($validated['bio']) ? strip_tags(trim($validated['bio'])) : ($user->anggotaProfile?->bio ?? ''),
            'pengalaman' => isset($validated['pengalaman']) ? strip_tags(trim($validated['pengalaman'])) : ($user->anggotaProfile?->pengalaman ?? ''),
            'keahlian' => $normalizedKeahlian,
        ];

        if ($angkatan) {
            $profileData['angkatan'] = $angkatan->label;
            $profileData['angkatan_fktp'] = $angkatan->angkatan_fktp;
            $profileData['angkatan_sekolah'] = $angkatan->angkatan_sekolah;
            $profileData['tahun_angkatan'] = $angkatan->tahun;
            $profileData['tahun_kelulusan'] = ! empty($validated['tahun_kelulusan']) ? (int) $validated['tahun_kelulusan'] : ($angkatan->tahun_kelulusan ?? ($angkatan->tahun + 3));
        } elseif (! empty($validated['tahun_kelulusan'])) {
            $profileData['tahun_kelulusan'] = (int) $validated['tahun_kelulusan'];
        }

        $user->anggotaProfile()->updateOrCreate(['user_id' => $user->id], $profileData);

        return back()->with('success', 'Profil berhasil diperbarui.');
    }

    public function portofolio(Request $request, User $user): Response
    {
        $user->load(['anggotaProfile', 'portofolios' => fn ($q) => $q->latest()]);

        $viewer = $request->user();
        $isOwner = $viewer !== null && $viewer->id === $user->id;
        $isAdmin = $viewer !== null && $viewer->isAdmin();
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
            'portofolios' => $user->portofolios->map(fn (Portofolio $p) => $this->mapPortofolio($p)),
            'isOwner' => $isOwner,
            'isAdmin' => $isAdmin,
        ]);
    }

    public function storePortofolio(PortofolioStoreRequest $request, User $user): RedirectResponse
    {
        Gate::authorize('createFor', [Portofolio::class, $user]);

        $validated = $request->validated();

        $filePath = null;
        $fileName = null;
        $mimeType = null;
        $fileSize = 0;

        if ($request->hasFile('file_portofolio')) {
            $file = $request->file('file_portofolio');
            $filePath = $file->store("portofolios/{$user->id}", 'local');
            $fileName = $file->getClientOriginalName();
            $mimeType = $file->getMimeType() ?? 'application/octet-stream';
            $fileSize = $file->getSize() ?? 0;
        }

        $gambarPath = null;
        if ($request->hasFile('gambar_portofolio')) {
            $gambarPath = $request->file('gambar_portofolio')->store("portofolios/{$user->id}/covers", 'local');
        }

        Portofolio::create([
            'user_id' => $user->id,
            'judul' => strip_tags(trim($validated['judul'])),
            'deskripsi' => strip_tags(trim($validated['deskripsi'])),
            'kategori' => strip_tags(trim($validated['kategori'])),
            'peran' => ! empty($validated['peran']) ? strip_tags(trim($validated['peran'])) : null,
            'teknologi' => ! empty($validated['teknologi']) ? strip_tags(trim($validated['teknologi'])) : null,
            'tahun' => ! empty($validated['tahun']) ? (int) $validated['tahun'] : (int) date('Y'),
            'gambar_path' => $gambarPath,
            'file_path' => $filePath,
            'file_name' => $fileName,
            'mime_type' => $mimeType,
            'file_size' => $fileSize,
            'tautan_eksternal' => $validated['tautan_eksternal'] ?? null,
            'tanggal_karya' => $validated['tanggal_karya'] ?? null,
        ]);

        return back()->with('success', 'Karya portofolio berhasil ditambahkan dan langsung tampil di profil.');
    }

    public function updatePortofolio(PortofolioStoreRequest $request, Portofolio $portofolio): RedirectResponse
    {
        Gate::authorize('update', $portofolio);

        $validated = $request->validated();
        $actor = $request->user();

        $payload = [
            'judul' => strip_tags(trim($validated['judul'])),
            'deskripsi' => strip_tags(trim($validated['deskripsi'])),
            'kategori' => strip_tags(trim($validated['kategori'])),
            'peran' => ! empty($validated['peran']) ? strip_tags(trim($validated['peran'])) : null,
            'teknologi' => ! empty($validated['teknologi']) ? strip_tags(trim($validated['teknologi'])) : null,
            'tahun' => ! empty($validated['tahun']) ? (int) $validated['tahun'] : $portofolio->tahun,
            'tautan_eksternal' => $validated['tautan_eksternal'] ?? null,
            'tanggal_karya' => $validated['tanggal_karya'] ?? null,
        ];

        if ($request->hasFile('file_portofolio')) {
            $file = $request->file('file_portofolio');
            $storedPath = $file->store("portofolios/{$portofolio->user_id}", 'local');
            $payload['file_path'] = $storedPath;
            $payload['file_name'] = $file->getClientOriginalName();
            $payload['mime_type'] = $file->getMimeType() ?? 'application/octet-stream';
            $payload['file_size'] = $file->getSize() ?? 0;
        }

        if ($request->hasFile('gambar_portofolio')) {
            $payload['gambar_path'] = $request->file('gambar_portofolio')->store("portofolios/{$portofolio->user_id}/covers", 'local');
        }

        if (! $actor->isAdmin()) {
            ProfileChangeRequest::create([
                'user_id' => $portofolio->user_id,
                'target_type' => 'portofolio',
                'action' => 'update',
                'target_id' => $portofolio->id,
                'payload' => $payload,
                'reason' => ! empty($validated['reason']) ? strip_tags(trim($validated['reason'])) : "Pengajuan perubahan portofolio \"{$portofolio->judul}\".",
                'status' => 'pending',
            ]);

            return back()->with('success', 'Pengajuan perubahan portofolio telah dikirim dan menunggu persetujuan Admin.');
        }

        if (isset($payload['file_path']) && $portofolio->file_path && Storage::disk('local')->exists($portofolio->file_path)) {
            Storage::disk('local')->delete($portofolio->file_path);
        }
        if (isset($payload['gambar_path']) && $portofolio->gambar_path && Storage::disk('local')->exists($portofolio->gambar_path)) {
            Storage::disk('local')->delete($portofolio->gambar_path);
        }

        $portofolio->update($payload);

        return back()->with('success', 'Karya portofolio berhasil diperbarui.');
    }

    public function destroyPortofolio(Request $request, Portofolio $portofolio): RedirectResponse
    {
        Gate::authorize('delete', $portofolio);

        if (! $request->user()->isAdmin()) {
            ProfileChangeRequest::create([
                'user_id' => $portofolio->user_id,
                'target_type' => 'portofolio',
                'action' => 'delete',
                'target_id' => $portofolio->id,
                'payload' => ['judul' => $portofolio->judul],
                'reason' => ! empty($request->input('reason')) ? strip_tags(trim((string) $request->input('reason'))) : "Pengajuan penghapusan portofolio \"{$portofolio->judul}\".",
                'status' => 'pending',
            ]);

            return back()->with('success', 'Pengajuan penghapusan portofolio telah dikirim dan menunggu persetujuan Admin.');
        }

        if ($portofolio->file_path && Storage::disk('local')->exists($portofolio->file_path)) {
            Storage::disk('local')->delete($portofolio->file_path);
        }
        if ($portofolio->gambar_path && Storage::disk('local')->exists($portofolio->gambar_path)) {
            Storage::disk('local')->delete($portofolio->gambar_path);
        }

        $portofolio->delete();

        return back()->with('success', 'Karya portofolio berhasil dihapus.');
    }

    public function serveFile(Request $request, Portofolio $portofolio): BinaryFileResponse
    {
        Gate::authorize('view', $portofolio);

        if (! $portofolio->file_path || ! Storage::disk('local')->exists($portofolio->file_path)) {
            abort(404, 'Berkas portofolio tidak ditemukan.');
        }

        $fullPath = Storage::disk('local')->path($portofolio->file_path);

        return response()->file($fullPath, [
            'Content-Type' => $portofolio->mime_type ?: 'application/octet-stream',
            'Content-Disposition' => 'inline; filename="'.addslashes(basename((string) $portofolio->file_name)).'"',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store, max-age=0',
        ]);
    }

    public function serveCover(Request $request, Portofolio $portofolio): BinaryFileResponse
    {
        Gate::authorize('view', $portofolio);

        if (! $portofolio->gambar_path || ! Storage::disk('local')->exists($portofolio->gambar_path)) {
            abort(404, 'Gambar portofolio tidak ditemukan.');
        }

        $fullPath = Storage::disk('local')->path($portofolio->gambar_path);

        return response()->file($fullPath, [
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store, max-age=0',
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function mapPortofolio(Portofolio $p): array
    {
        return [
            'id' => $p->id,
            'judul' => $p->judul,
            'deskripsi' => $p->deskripsi,
            'kategori' => $p->kategori,
            'peran' => $p->peran,
            'teknologi' => $p->teknologi,
            'tahun' => $p->tahun,
            'file_name' => $p->file_name,
            'mime_type' => $p->mime_type,
            'file_size' => $p->file_size,
            'is_pdf' => $p->isPdf(),
            'is_image' => $p->isImage(),
            'tautan_eksternal' => $p->tautan_eksternal,
            'tanggal_karya' => $p->tanggal_karya?->format('Y-m-d'),
            'file_url' => $p->file_path ? route('portofolio.file', $p->id) : null,
            'gambar_url' => $p->gambar_path ? route('portofolio.cover', $p->id) : null,
            'created_at' => $p->created_at?->toISOString(),
        ];
    }
}
