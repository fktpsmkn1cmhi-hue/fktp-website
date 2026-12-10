<?php

namespace App\Http\Controllers\Public;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Http\Requests\PortofolioStoreRequest;
use App\Http\Requests\ProfilAnggotaUpdateRequest;
use App\Models\Angkatan;
use App\Models\Jurusan;
use App\Models\Portofolio;
use App\Models\PortofolioAccessLog;
use App\Models\ProfileChangeRequest;
use App\Models\User;
use App\Services\PortfolioWatermarkService;
use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class ProfilAnggotaController extends Controller
{
    public function __construct(
        private readonly PortfolioWatermarkService $watermarkService
    ) {}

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

        return back()->with('success', 'Permintaan verifikasi beserta alasan Anda berhasil dikirim.');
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
        $sessionId = $request->session()->getId();
        $isOwner = $viewer->id === $user->id;
        $isAdmin = $viewer->isAdmin();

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

        $tampilkanEmail = (bool) ($profile?->tampilkan_email ?? true);
        $tampilkanTglLahir = (bool) ($profile?->tampilkan_tanggal_lahir ?? true);
        $effectiveEmail = $profile?->email_kontak ?: $user->email;
        $hasEmailKontak = $tampilkanEmail && ! empty($effectiveEmail);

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

        $visiblePortofolios = $user->portofolios
            ->filter(fn (Portofolio $p) => ($isOwner || $isAdmin) || $p->watermark_status === 'ready')
            ->map(fn (Portofolio $p) => $this->mapPortofolio($p, $viewer, $sessionId))
            ->values();

        return Inertia::render('Public/Profil/Show', [
            'profil' => [
                'id' => $user->id,
                'name' => $user->name ?: '-',
                'role' => $roleVal,
                'avatar_url' => $user->avatar_url,
                'no_hp' => ($isOwner || $isAdmin) ? $user->no_hp : null,
                'status' => $profile?->status ?: 'aktif',
                'status_key' => $statusKey,
                'is_demisioner' => $isDemisioner,
                'jabatan' => $profile?->jabatan ?: ($isPengurus ? 'Pengurus' : 'Anggota'),
                'divisi' => $isPengurus ? ($profile?->divisi ?: 'Pendidikan') : null,
                'kelas' => $profile?->formatted_kelas ?? '-',
                'kelas_raw' => $profile?->kelas ?: 'A',
                'jurusan' => $profile?->jurusan ?: '-',
                'tanggal_lahir' => ($isOwner || $isAdmin) ? ($profile?->tanggal_lahir?->format('Y-m-d') ?? '') : null,
                'tanggal_lahir_label' => ($isOwner || $isAdmin || $tampilkanTglLahir) ? ($profile?->formatted_tanggal_lahir ?? '-') : null,
                'tampilkan_tanggal_lahir' => $tampilkanTglLahir,
                'email_kontak' => ($isOwner || $isAdmin) ? ($profile?->email_kontak ?? '') : null,
                'tampilkan_email' => $tampilkanEmail,
                'has_email_kontak' => $hasEmailKontak,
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
                'portofolios_count' => $visiblePortofolios->count(),
            ],
            'portofolios' => $visiblePortofolios,
            'viewerWatermark' => ($viewer->name ?: 'Pengguna').($viewer->username ? " (@{$viewer->username})" : ''),
            'pendingChangeRequests' => $pendingChangeRequests,
            'isOwner' => $isOwner,
            'isAdmin' => $isAdmin,
            'canViewPortfolio' => true,
            'validDivisi' => ProfilAnggotaUpdateRequest::VALID_DIVISI,
            'validAngkatan' => $angkatanOptions->all(),
            'validJurusan' => Jurusan::options()->values()->all(),
        ]);
    }

    public function portofolio(Request $request, User $user): Response
    {
        $user->load(['anggotaProfile', 'portofolios' => fn ($q) => $q->latest()]);
        $viewer = $request->user();
        $sessionId = $request->session()->getId();
        $isOwner = $viewer->id === $user->id;
        $isAdmin = $viewer->isAdmin();

        $profile = $user->anggotaProfile;
        $visiblePortofolios = $user->portofolios
            ->filter(fn (Portofolio $p) => ($isOwner || $isAdmin) || $p->watermark_status === 'ready')
            ->map(fn (Portofolio $p) => $this->mapPortofolio($p, $viewer, $sessionId))
            ->values();

        return Inertia::render('Public/Profil/Portofolio', [
            'pemilik' => [
                'id' => $user->id,
                'name' => $user->name ?: '-',
                'avatar_url' => $user->avatar_url,
                'jabatan' => $profile?->jabatan ?: 'Anggota',
                'divisi' => $profile?->divisi ?: 'Pendidikan',
                'angkatan' => $profile?->formatted_angkatan ?? '-',
            ],
            'portofolios' => $visiblePortofolios,
            'viewerWatermark' => ($viewer->name ?: 'Pengguna').($viewer->username ? " (@{$viewer->username})" : ''),
            'canManage' => $isOwner || $isAdmin,
        ]);
    }

    /**
     * Endpoint terproteksi untuk mengambil email kontak (tidak ditulis polos di HTML).
     */
    public function kontakEmail(Request $request, User $user): JsonResponse
    {
        $viewer = $request->user();
        $profile = $user->anggotaProfile;
        $isOwnerOrAdmin = $viewer->id === $user->id || $viewer->isAdmin();

        $allowed = $isOwnerOrAdmin || (bool) ($profile?->tampilkan_email ?? true);
        $email = $allowed ? ($profile?->email_kontak ?: $user->email) : null;

        if (! $email) {
            return response()->json(['message' => 'Email kontak tidak tersedia atau disembunyikan pemilik.'], 404);
        }

        return response()->json([
            'email' => $email,
            'mailto' => 'mailto:'.$email,
        ])->header('Cache-Control', 'no-store, private');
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

        // Saklar privasi & email kontak selalu bisa diperbarui langsung oleh pemilik
        $emailKontak = array_key_exists('email_kontak', $validated)
            ? (! empty($validated['email_kontak']) ? strtolower(trim((string) $validated['email_kontak'])) : null)
            : $user->anggotaProfile?->email_kontak;
        $tampilkanEmail = array_key_exists('tampilkan_email', $validated)
            ? (bool) $validated['tampilkan_email']
            : (bool) ($user->anggotaProfile?->tampilkan_email ?? true);
        $tampilkanTglLahir = array_key_exists('tampilkan_tanggal_lahir', $validated)
            ? (bool) $validated['tampilkan_tanggal_lahir']
            : (bool) ($user->anggotaProfile?->tampilkan_tanggal_lahir ?? true);

        if (! $isAdmin) {
            // Simpan saklar privasi & email kontak langsung
            $user->anggotaProfile()->updateOrCreate(
                ['user_id' => $user->id],
                [
                    'email_kontak' => $emailKontak,
                    'tampilkan_email' => $tampilkanEmail,
                    'tampilkan_tanggal_lahir' => $tampilkanTglLahir,
                ]
            );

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

            return back()->with('success', 'Pengaturan privasi disimpan. Pengajuan perubahan profil & keahlian telah dikirim ke Admin.');
        }

        // Admin: dapat mengubah semua data secara langsung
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
            'tanggal_lahir' => $validated['tanggal_lahir'] ?? $user->anggotaProfile?->tanggal_lahir,
            'divisi' => $divisi,
            'tahun_kelulusan' => ! empty($validated['tahun_kelulusan']) ? (int) $validated['tahun_kelulusan'] : $user->anggotaProfile?->tahun_kelulusan,
            'bio' => isset($validated['bio']) ? strip_tags(trim($validated['bio'])) : ($user->anggotaProfile?->bio ?? ''),
            'pengalaman' => isset($validated['pengalaman']) ? strip_tags(trim($validated['pengalaman'])) : ($user->anggotaProfile?->pengalaman ?? ''),
            'keahlian' => $normalizedKeahlian,
            'email_kontak' => $emailKontak,
            'tampilkan_email' => $tampilkanEmail,
            'tampilkan_tanggal_lahir' => $tampilkanTglLahir,
            'onboarding_completed' => true,
        ];

        if ($angkatan) {
            $profileData['angkatan'] = $angkatan->label;
            $profileData['angkatan_fktp'] = $angkatan->angkatan_fktp;
            $profileData['angkatan_sekolah'] = $angkatan->angkatan_sekolah;
            $profileData['tahun_angkatan'] = $angkatan->tahun;
        }

        $user->anggotaProfile()->updateOrCreate(['user_id' => $user->id], $profileData);

        return back()->with('success', 'Data profil berhasil diperbarui.');
    }

    public function storePortofolio(PortofolioStoreRequest $request, User $user): RedirectResponse
    {
        Gate::authorize('createFor', [Portofolio::class, $user]);

        $validated = $request->validated();

        $file = $request->file('file_portofolio');
        $storedPath = $file ? $file->store('private/portofolios/'.$user->id, 'local') : null;

        $cover = $request->file('gambar_portofolio');
        $coverPath = $cover ? $cover->store('private/portofolio-covers/'.$user->id, 'local') : null;

        $portofolio = Portofolio::create([
            'user_id' => $user->id,
            'judul' => strip_tags(trim($validated['judul'])),
            'deskripsi' => strip_tags(trim($validated['deskripsi'])),
            'kategori' => strip_tags(trim($validated['kategori'])),
            'peran' => ! empty($validated['peran']) ? strip_tags(trim($validated['peran'])) : null,
            'teknologi' => ! empty($validated['teknologi']) ? strip_tags(trim($validated['teknologi'])) : null,
            'tahun' => ! empty($validated['tahun']) ? (int) $validated['tahun'] : (int) date('Y'),
            'gambar_path' => $coverPath,
            'file_path' => $storedPath,
            'original_file_path' => $storedPath,
            'watermark_status' => ($storedPath || $coverPath) ? 'processing' : 'ready',
            'file_name' => $file ? $file->getClientOriginalName() : null,
            'mime_type' => $file ? $file->getMimeType() : null,
            'file_size' => $file ? $file->getSize() : null,
            'tautan_eksternal' => ! empty($validated['tautan_eksternal']) ? trim($validated['tautan_eksternal']) : null,
            'tanggal_karya' => $validated['tanggal_karya'] ?? null,
        ]);

        if ($storedPath || $coverPath) {
            $ok = $this->watermarkService->process($portofolio);
            if (! $ok) {
                return back()->with('error', 'Portofolio tersimpan tetapi pembuatan watermark gagal. Karya disembunyikan sampai watermark berhasil dibuat.');
            }
        }

        return back()->with('success', 'Karya portofolio berhasil ditambahkan dan dilindungi watermark logo FKTP.');
    }

    public function updatePortofolio(PortofolioStoreRequest $request, Portofolio $portofolio): RedirectResponse
    {
        Gate::authorize('update', $portofolio);

        $actor = $request->user();
        $validated = $request->validated();

        $file = $request->file('file_portofolio');
        $cover = $request->file('gambar_portofolio');

        $newFilePath = $file ? $file->store('private/portofolios/'.$portofolio->user_id, 'local') : null;
        $newCoverPath = $cover ? $cover->store('private/portofolio-covers/'.$portofolio->user_id, 'local') : null;

        if (! $actor->isAdmin()) {
            $payload = [
                'judul' => strip_tags(trim($validated['judul'])),
                'deskripsi' => strip_tags(trim($validated['deskripsi'])),
                'kategori' => strip_tags(trim($validated['kategori'])),
                'peran' => ! empty($validated['peran']) ? strip_tags(trim($validated['peran'])) : null,
                'teknologi' => ! empty($validated['teknologi']) ? strip_tags(trim($validated['teknologi'])) : null,
                'tahun' => ! empty($validated['tahun']) ? (int) $validated['tahun'] : $portofolio->tahun,
                'tautan_eksternal' => ! empty($validated['tautan_eksternal']) ? trim($validated['tautan_eksternal']) : null,
            ];

            if ($newFilePath && $file) {
                $payload['file_path'] = $newFilePath;
                $payload['original_file_path'] = $newFilePath;
                $payload['file_name'] = $file->getClientOriginalName();
                $payload['mime_type'] = $file->getMimeType();
                $payload['file_size'] = $file->getSize();
            }
            if ($newCoverPath) {
                $payload['gambar_path'] = $newCoverPath;
            }

            ProfileChangeRequest::create([
                'user_id' => $portofolio->user_id,
                'target_type' => 'portofolio',
                'action' => 'update',
                'target_id' => $portofolio->id,
                'payload' => $payload,
                'reason' => ! empty($validated['reason']) ? strip_tags(trim($validated['reason'])) : "Pengajuan ubah portofolio: {$portofolio->judul}",
                'status' => 'pending',
            ]);

            return back()->with('success', 'Pengajuan perubahan portofolio berhasil dikirim ke Admin untuk disetujui.');
        }

        if ($newFilePath && $file) {
            $portofolio->file_path = $newFilePath;
            $portofolio->original_file_path = $newFilePath;
            $portofolio->file_name = $file->getClientOriginalName();
            $portofolio->mime_type = $file->getMimeType();
            $portofolio->file_size = $file->getSize();
        }
        if ($newCoverPath) {
            $portofolio->gambar_path = $newCoverPath;
        }

        $portofolio->judul = strip_tags(trim($validated['judul']));
        $portofolio->deskripsi = strip_tags(trim($validated['deskripsi']));
        $portofolio->kategori = strip_tags(trim($validated['kategori']));
        $portofolio->peran = ! empty($validated['peran']) ? strip_tags(trim($validated['peran'])) : null;
        $portofolio->teknologi = ! empty($validated['teknologi']) ? strip_tags(trim($validated['teknologi'])) : null;
        $portofolio->tahun = ! empty($validated['tahun']) ? (int) $validated['tahun'] : $portofolio->tahun;
        $portofolio->tautan_eksternal = ! empty($validated['tautan_eksternal']) ? trim($validated['tautan_eksternal']) : null;
        $portofolio->save();

        if ($newFilePath || $newCoverPath) {
            $this->watermarkService->process($portofolio);
        }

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
                'reason' => $request->input('reason') ? strip_tags(trim((string) $request->input('reason'))) : "Pengajuan hapus portofolio: {$portofolio->judul}",
                'status' => 'pending',
            ]);

            return back()->with('success', 'Pengajuan penghapusan portofolio berhasil dikirim. Portofolio akan terhapus setelah disetujui Admin.');
        }

        foreach (array_merge([$portofolio->file_path, $portofolio->original_file_path, $portofolio->gambar_path, $portofolio->watermark_cover_path], $portofolio->watermark_paths ?? []) as $path) {
            if ($path && Storage::disk('local')->exists($path)) {
                Storage::disk('local')->delete($path);
            }
        }

        $portofolio->delete();

        return back()->with('success', 'Karya portofolio berhasil dihapus.');
    }

    /**
     * Kirim halaman portofolio BER-WATERMARK lewat token berumur 60 detik yang terikat akun & sesi.
     * File asli / PDF asli TIDAK PERNAH dikirim.
     */
    public function serveWatermarkedPage(Request $request, Portofolio $portofolio, int $page): BinaryFileResponse
    {
        return $this->serveProtectedWatermark($request, $portofolio, 'page', $page);
    }

    public function serveWatermarkedCover(Request $request, Portofolio $portofolio): BinaryFileResponse
    {
        return $this->serveProtectedWatermark($request, $portofolio, 'cover', 1);
    }

    private function serveProtectedWatermark(Request $request, Portofolio $portofolio, string $kind, int $page): BinaryFileResponse
    {
        $viewer = $request->user();
        $ip = (string) $request->ip();

        // Pembatasan kecepatan akses per akun dan per IP (blokir sementara jika terlalu cepat)
        $userKey = 'pf_view_user:'.$viewer->id;
        $ipKey = 'pf_view_ip:'.$ip;
        if (RateLimiter::tooManyAttempts($userKey, 60) || RateLimiter::tooManyAttempts($ipKey, 90)) {
            abort(429, 'Terlalu banyak permintaan akses portofolio. Akses dibatasi sementara, coba lagi dalam 1 menit.');
        }
        RateLimiter::hit($userKey, 60);
        RateLimiter::hit($ipKey, 60);

        // Wajib token berumur pendek yang terikat ke user_id dan session_id
        $token = trim((string) $request->query('token', ''));
        $meta = $token !== '' ? Cache::get('pf_tok:'.$token) : null;

        if (
            ! is_array($meta)
            || (int) ($meta['user_id'] ?? 0) !== $viewer->id
            || (string) ($meta['session_id'] ?? '') !== $request->session()->getId()
            || (int) ($meta['portofolio_id'] ?? 0) !== $portofolio->id
            || (string) ($meta['kind'] ?? '') !== $kind
            || (int) ($meta['page'] ?? 0) !== $page
        ) {
            abort(403, 'Token akses portofolio tidak valid atau sudah kedaluwarsa.');
        }

        if ($portofolio->watermark_status !== 'ready') {
            abort(404, 'Watermark portofolio belum tersedia.');
        }

        $targetPath = $kind === 'cover'
            ? $portofolio->watermark_cover_path
            : ($portofolio->watermark_paths[$page - 1] ?? null);

        if (! $targetPath || ! Storage::disk('local')->exists($targetPath)) {
            abort(404, 'Gambar portofolio ber-watermark tidak ditemukan.');
        }

        PortofolioAccessLog::create([
            'portofolio_id' => $portofolio->id,
            'user_id' => $viewer->id,
            'ip_address' => $ip,
            'user_agent' => mb_substr((string) $request->userAgent(), 0, 250),
            'halaman' => $page,
        ]);

        return response()->file(Storage::disk('local')->path($targetPath), [
            'Content-Type' => 'image/png',
            'Cache-Control' => 'no-store, no-cache, must-revalidate, max-age=0, private',
            'Pragma' => 'no-cache',
            'X-Robots-Tag' => 'noimageindex, noindex',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    private function issueToken(int $userId, string $sessionId, int $portofolioId, string $kind, int $page): string
    {
        $token = Str::random(48);
        Cache::put('pf_tok:'.$token, [
            'user_id' => $userId,
            'session_id' => $sessionId,
            'portofolio_id' => $portofolioId,
            'kind' => $kind,
            'page' => $page,
        ], now()->addSeconds(60));

        return $token;
    }

    /**
     * @return array<string, mixed>
     */
    private function mapPortofolio(Portofolio $p, User $viewer, string $sessionId): array
    {
        $pages = [];
        $coverUrl = null;

        if ($p->watermark_status === 'ready') {
            if ($p->watermark_cover_path && Storage::disk('local')->exists($p->watermark_cover_path)) {
                $tok = $this->issueToken($viewer->id, $sessionId, $p->id, 'cover', 1);
                $coverUrl = route('portofolio.cover-wm', ['portofolio' => $p->id, 'token' => $tok]);
            }

            foreach ($p->watermark_paths ?? [] as $idx => $relPath) {
                if ($relPath && Storage::disk('local')->exists($relPath)) {
                    $pageNum = $idx + 1;
                    $tok = $this->issueToken($viewer->id, $sessionId, $p->id, 'page', $pageNum);
                    $pages[] = [
                        'page' => $pageNum,
                        'url' => route('portofolio.page', ['portofolio' => $p->id, 'page' => $pageNum, 'token' => $tok]),
                    ];
                }
            }
        }

        return [
            'id' => $p->id,
            'judul' => $p->judul,
            'deskripsi' => $p->deskripsi,
            'kategori' => $p->kategori,
            'peran' => $p->peran,
            'teknologi' => $p->teknologi,
            'tahun' => $p->tahun,
            'tautan_eksternal' => $p->tautan_eksternal,
            'tanggal_karya' => $p->tanggal_karya?->format('Y-m-d'),
            'watermark_status' => $p->watermark_status ?? 'processing',
            'watermark_error' => $p->watermark_error,
            'cover_url' => $coverUrl,
            'pages' => $pages,
            'page_count' => count($pages),
            'created_at' => $p->created_at?->toISOString(),
        ];
    }
}
