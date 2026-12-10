<?php

namespace App\Http\Controllers\Dashboard;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Models\AnggotaProfile;
use App\Models\Jurusan;
use App\Models\User;
use App\Services\ActivityLogger;
use App\Services\CredentialGeneratorService;
use App\Services\ImportParserService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PengurusDashboardController extends Controller
{
    /**
     * Check if user is authorized to view pengurus directory.
     * Allowed: Admin, Pengurus Inti, Mentor / Pembina.
     */
    private function authorizeView(User $user): void
    {
        $role = is_string($user->role) ? $user->role : $user->role->value;
        $isPengurusInti = $user->isPengurusInti();

        if ($role !== 'admin' && $role !== 'mentor' && ! $isPengurusInti) {
            abort(403, 'Akses terbatas. Hanya Pengurus Inti, Pembina/Mentor, dan Admin yang berwenang melihat data pengurus.');
        }
    }

    /**
     * Check if user is authorized to manage (create, edit, delete) pengurus data.
     * Allowed: Admin and Pengurus Inti ONLY. Mentor is NOT allowed to manage!
     */
    private function authorizeManage(User $user): void
    {
        $role = is_string($user->role) ? $user->role : $user->role->value;
        $isPengurusInti = $user->isPengurusInti();

        if ($role !== 'admin' && ! $isPengurusInti) {
            abort(403, 'Akses terbatas. Hanya Pengurus Inti dan Admin yang berwenang menambah, mengedit, atau menghapus data pengurus.');
        }
    }

    /**
     * Scope query to Pengurus (including Pengurus Inti who automatically hold Role::Admin).
     */
    private function scopePengurus($query)
    {
        return $query->where(function ($q) {
            $q->where('role', Role::Pengurus->value)
                ->orWhere(function ($sub) {
                    $sub->where('role', Role::Admin->value)
                        ->whereHas('anggotaProfile', function ($p) {
                            $p->whereRaw('LOWER(divisi) = ?', ['inti']);
                        });
                });
        });
    }

    public function index(Request $request): Response
    {
        $user = $request->user();
        $this->authorizeView($user);

        $showTrash = $request->boolean('trash');
        $divisiFilter = $request->query('divisi');
        $angkatanFilter = $request->query('angkatan');
        $jurusanFilter = $request->query('jurusan');
        $statusFilter = $request->query('status');
        $search = $request->query('search');

        $query = $this->scopePengurus(User::with('anggotaProfile'));

        if ($showTrash) {
            $query->ownedTrash($request->user()->id)->latest('deleted_at');
        } else {
            $query->latest();
        }

        if ($divisiFilter) {
            $query->whereHas('anggotaProfile', function ($q) use ($divisiFilter) {
                $q->whereRaw('LOWER(divisi) = ?', [strtolower(trim($divisiFilter))]);
            });
        }

        if ($angkatanFilter && $angkatanFilter !== 'semua') {
            $query->whereHas('anggotaProfile', function ($q) use ($angkatanFilter) {
                $q->where('angkatan', $angkatanFilter);
            });
        }

        if ($jurusanFilter) {
            $query->whereHas('anggotaProfile', function ($q) use ($jurusanFilter) {
                $q->where('jurusan', 'like', "%{$jurusanFilter}%");
            });
        }

        if ($statusFilter && in_array($statusFilter, ['aktif', 'pasif', 'lengser'], true)) {
            $query->whereHas('anggotaProfile', function ($q) use ($statusFilter) {
                $q->where('status', $statusFilter);
            });
        }

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('username', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('no_hp', 'like', "%{$search}%")
                    ->orWhereHas('anggotaProfile', function ($sub) use ($search) {
                        $sub->where('divisi', 'like', "%{$search}%")
                            ->orWhere('jabatan', 'like', "%{$search}%")
                            ->orWhere('kelas', 'like', "%{$search}%")
                            ->orWhere('jurusan', 'like', "%{$search}%")
                            ->orWhere('angkatan', 'like', "%{$search}%");
                    });
            });
        }

        $sort = $request->query('sort', 'latest');
        match ($sort) {
            'name_asc' => $query->orderBy('name', 'asc'),
            'name_desc' => $query->orderBy('name', 'desc'),
            'oldest' => $query->oldest(),
            'divisi_asc' => $query->orderBy(AnggotaProfile::select('divisi')->whereColumn('anggota_profiles.user_id', 'users.id'), 'asc'),
            'divisi_desc' => $query->orderBy(AnggotaProfile::select('divisi')->whereColumn('anggota_profiles.user_id', 'users.id'), 'desc'),
            'status' => $query->orderBy(AnggotaProfile::select('status')->whereColumn('anggota_profiles.user_id', 'users.id'), 'asc'),
            default => $query->latest(),
        };

        $pengurusList = $query->paginate(10)->withQueryString();
        $trashCount = $this->scopePengurus(User::ownedTrash($request->user()->id))->count();

        // Calculate statistics per division & status
        $stats = [
            'total_pengurus' => $this->scopePengurus(User::query())->count(),
            'total_aktif' => $this->scopePengurus(User::query())->whereHas('anggotaProfile', fn ($q) => $q->where('status', 'aktif'))->count(),
            'total_pasif' => $this->scopePengurus(User::query())->whereHas('anggotaProfile', fn ($q) => $q->where('status', 'pasif'))->count(),
            'total_lengser' => $this->scopePengurus(User::query())->whereHas('anggotaProfile', fn ($q) => $q->where('status', 'lengser'))->count(),
            'divisi_inti' => $this->scopePengurus(User::query())->whereHas('anggotaProfile', fn ($q) => $q->whereRaw('LOWER(divisi) = ?', ['inti']))->count(),
            'divisi_media' => $this->scopePengurus(User::query())->whereHas('anggotaProfile', fn ($q) => $q->whereRaw('LOWER(divisi) = ?', ['media']))->count(),
            'divisi_acara' => $this->scopePengurus(User::query())->whereHas('anggotaProfile', fn ($q) => $q->whereRaw('LOWER(divisi) = ?', ['acara']))->count(),
            'divisi_pendidikan' => $this->scopePengurus(User::query())->whereHas('anggotaProfile', fn ($q) => $q->whereRaw('LOWER(divisi) = ?', ['pendidikan']))->count(),
            'divisi_humas' => $this->scopePengurus(User::query())->whereHas('anggotaProfile', fn ($q) => $q->whereRaw('LOWER(divisi) = ?', ['humas']))->count(),
        ];

        $role = is_string($user->role) ? $user->role : $user->role->value;
        $canManage = $role === 'admin' || $user->isPengurusInti();

        $anggotaOptions = User::where('role', Role::Anggota->value)
            ->with('anggotaProfile')
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'no_hp', 'avatar_url'])
            ->map(fn ($u) => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'no_hp' => $u->no_hp ?? '',
                'avatar_url' => $u->avatar_url,
                'kelas' => $u->anggotaProfile?->kelas ?? '',
                'jurusan' => $u->anggotaProfile?->jurusan ?? '',
                'angkatan' => $u->anggotaProfile?->angkatan_sekolah ? (string) $u->anggotaProfile->angkatan_sekolah : ($u->anggotaProfile?->angkatan ?? '51'),
                'angkatan_fktp' => $u->anggotaProfile?->angkatan_fktp ? (string) $u->anggotaProfile->angkatan_fktp : '',
                'tahun_kelulusan' => $u->anggotaProfile?->tahun_kelulusan ? (string) $u->anggotaProfile->tahun_kelulusan : '',
                'tanggal_lahir' => $u->anggotaProfile?->tanggal_lahir?->format('Y-m-d') ?? '',
                'keahlian' => $u->anggotaProfile?->keahlian ?? '',
            ]);

        $angkatanOptions = AnggotaProfile::whereNotNull('angkatan')
            ->distinct()
            ->pluck('angkatan')
            ->filter()
            ->merge(['51', '52'])
            ->unique()
            ->values();

        return Inertia::render('Dashboard/Pengurus/Index', [
            'pengurusList' => $pengurusList,
            'stats' => $stats,
            'filters' => [
                'divisi' => $divisiFilter,
                'angkatan' => $angkatanFilter,
                'jurusan' => $jurusanFilter,
                'status' => $statusFilter,
                'search' => $search,
                'sort' => $sort,
            ],
            'angkatanOptions' => $angkatanOptions,
            'jurusanOptions' => Jurusan::options()->values(),
            'canManage' => $canManage,
            'showTrash' => $showTrash,
            'trashCount' => $trashCount,
            'anggotaOptions' => $anggotaOptions,
        ]);
    }

    private function deleteLocalAvatar(?string $avatarUrl): void
    {
        if (! $avatarUrl || ! str_starts_with($avatarUrl, '/storage/')) {
            return;
        }

        $relativePath = substr($avatarUrl, strlen('/storage/'));
        if ($relativePath !== '' && Storage::disk('public')->exists($relativePath)) {
            Storage::disk('public')->delete($relativePath);
        }
    }

    public function store(Request $request): RedirectResponse
    {
        $this->authorizeManage($request->user());

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255'],
            'username' => ['nullable', 'string', 'max:50'],
            'no_hp' => ['nullable', 'string', 'max:20'],
            'divisi' => ['required', 'string'],
            'jabatan' => ['required', 'string', 'max:100'],
            'kelas' => ['nullable', 'string', 'max:50'],
            'jurusan' => ['required', 'string', 'max:120'],
            'angkatan' => ['nullable', 'string', 'max:50'],
            'angkatan_fktp' => ['nullable', 'integer', 'min:1', 'max:999'],
            'angkatan_sekolah' => ['nullable', 'integer', 'min:51', 'max:999'],
            'tahun_kelulusan' => ['nullable', 'integer', 'min:2026', 'max:2110'],
            'tanggal_lahir' => ['nullable', 'date', 'before_or_equal:today'],
            'keahlian' => ['nullable', 'string', 'max:300'],
            'status' => ['nullable', 'string', 'in:aktif,pasif,lengser'],
            'password' => ['nullable', 'string', 'min:6'],
            'foto' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ], [
            'name.required' => 'Nama lengkap pengurus wajib diisi.',
            'email.required' => 'Alamat email wajib diisi.',
            'email.email' => 'Format alamat email tidak valid.',
            'divisi.required' => 'Divisi pengurus wajib dipilih.',
            'jabatan.required' => 'Jabatan pengurus wajib dipilih.',
            'jurusan.required' => 'Jurusan wajib dipilih.',
            'angkatan_sekolah.min' => 'Angkatan sekolah minimal dimulai dari 51.',
            'tahun_kelulusan.integer' => 'Tahun kelulusan harus berupa angka tahun.',
            'tahun_kelulusan.min' => 'Tahun kelulusan minimal 2026.',
            'tahun_kelulusan.max' => 'Tahun kelulusan maksimal 2110.',
            'tanggal_lahir.date' => 'Tanggal lahir harus berupa tanggal yang valid.',
            'tanggal_lahir.before_or_equal' => 'Tanggal lahir tidak boleh di masa depan.',
            'password.min' => 'Password minimal harus 6 karakter.',
            'foto.image' => 'Berkas foto harus berupa gambar.',
            'foto.mimes' => 'Format foto harus JPG, PNG, atau WEBP.',
            'foto.max' => 'Ukuran foto maksimal 5 MB.',
        ]);

        $email = strtolower(trim($validated['email']));
        $rawDivisi = trim($validated['divisi']);
        $divisi = ucfirst(strtolower($rawDivisi));
        $validDivisi = ['Media', 'Acara', 'Pendidikan', 'Humas', 'Inti'];
        if (! in_array($divisi, $validDivisi, true)) {
            $divisi = 'Media';
        }

        $jabatan = trim($validated['jabatan']);
        $kelas = ! empty($validated['kelas']) ? trim($validated['kelas']) : '-';
        $jurusan = trim($validated['jurusan']);
        $angkatanSekolah = ! empty($validated['angkatan_sekolah'])
            ? (int) $validated['angkatan_sekolah']
            : (! empty($validated['angkatan']) && is_numeric($validated['angkatan']) ? max(51, (int) $validated['angkatan']) : 51);
        $angkatanFktp = ! empty($validated['angkatan_fktp']) ? (int) $validated['angkatan_fktp'] : null;
        $angkatan = (string) $angkatanSekolah;
        $tahunAngkatan = 2026 + ($angkatanSekolah - 51);
        $tahunKelulusan = ! empty($validated['tahun_kelulusan']) ? (int) $validated['tahun_kelulusan'] : null;

        $isKoangJabatan = str_contains(strtolower($jabatan), 'koang') || str_contains(strtolower($jabatan), 'koordinator angkatan');
        if ($isKoangJabatan) {
            if (! $request->user()->isAdmin()) {
                abort(403, 'Hanya Admin yang berwenang menetapkan jabatan Koordinator Angkatan (Koang).');
            }
            if ($divisi !== 'Inti' || $angkatanSekolah !== 51 || ($angkatanFktp !== null && $angkatanFktp !== 1)) {
                return back()
                    ->withErrors(['jabatan' => 'Jabatan Koordinator Angkatan (Koang) hanya diperbolehkan untuk Divisi Inti Angkatan 1 (@51).'])
                    ->withInput();
            }
            $angkatanFktp = 1;
        }

        $tanggalLahir = ! empty($validated['tanggal_lahir']) ? $validated['tanggal_lahir'] : null;
        $keahlian = ! empty($validated['keahlian']) ? trim($validated['keahlian']) : null;
        $status = ! empty($validated['status']) ? $validated['status'] : 'aktif';
        $noHp = ! empty($validated['no_hp']) ? trim($validated['no_hp']) : null;

        $uploadedAvatarUrl = null;
        if ($request->hasFile('foto')) {
            $storedPath = $request->file('foto')->store('avatars', 'public');
            $uploadedAvatarUrl = '/storage/'.$storedPath;
        }

        $profilePayload = [
            'divisi' => $divisi,
            'jabatan' => $jabatan,
            'kelas' => $kelas,
            'jurusan' => $jurusan,
            'status' => $status,
            'angkatan' => $angkatan,
            'angkatan_fktp' => $angkatanFktp,
            'angkatan_sekolah' => $angkatanSekolah,
            'tahun_angkatan' => $tahunAngkatan,
            'tahun_kelulusan' => $tahunKelulusan,
            'tanggal_lahir' => $tanggalLahir,
            'keahlian' => $keahlian,
        ];

        // Pengurus Inti otomatis mendapatkan role Admin; divisi lain tetap Pengurus biasa
        $targetRole = $divisi === 'Inti' ? Role::Admin : Role::Pengurus;

        // Check if user already exists (active or trashed)
        $existingUser = User::withTrashed()->where('email', $email)->first();

        if ($existingUser) {
            if ($existingUser->trashed()) {
                // Restore trashed user and upgrade to Pengurus / Admin (Inti)
                $existingUser->restore();
                $existingUser->role = $targetRole;
                $existingUser->name = $validated['name'];
                if ($noHp) {
                    $existingUser->no_hp = $noHp;
                }
                if ($uploadedAvatarUrl) {
                    $this->deleteLocalAvatar($existingUser->avatar_url);
                    $existingUser->avatar_url = $uploadedAvatarUrl;
                }
                if (! empty($validated['password'])) {
                    $existingUser->password = Hash::make($validated['password']);
                    $existingUser->initial_password = $validated['password'];
                }
                $existingUser->save();

                $existingUser->anggotaProfile()->updateOrCreate(
                    ['user_id' => $existingUser->id],
                    $profilePayload
                );

                ActivityLogger::log(
                    'Pengurus',
                    'pulihkan',
                    "Memulihkan dan menugaskan pengurus: {$existingUser->name} ({$divisi} - {$jabatan}, Angkatan {$angkatan})",
                    $request->user()
                );

                return back()->with('success', "Data pengurus {$existingUser->name} berhasil dipulihkan dari Baru Dihapus dan diperbarui!");
            }

            $existingRole = is_string($existingUser->role) ? $existingUser->role : $existingUser->role->value;
            if ($existingRole === 'pengurus' || ($existingRole === 'admin' && $existingUser->anggotaProfile)) {
                if ($uploadedAvatarUrl) {
                    $this->deleteLocalAvatar($uploadedAvatarUrl);
                }

                return back()->withErrors(['email' => 'Pengurus dengan email ini sudah terdaftar dalam sistem.'])->withInput();
            }

            // Existing account is Anggota/User: promote to Pengurus (or Admin if Inti)!
            $existingUser->role = $targetRole;
            $existingUser->name = $validated['name'];
            if ($noHp) {
                $existingUser->no_hp = $noHp;
            }
            if ($uploadedAvatarUrl) {
                $this->deleteLocalAvatar($existingUser->avatar_url);
                $existingUser->avatar_url = $uploadedAvatarUrl;
            }
            if (! empty($validated['password'])) {
                $existingUser->password = Hash::make($validated['password']);
                $existingUser->initial_password = $validated['password'];
            }
            $existingUser->save();

            $existingUser->anggotaProfile()->updateOrCreate(
                ['user_id' => $existingUser->id],
                $profilePayload
            );

            ActivityLogger::log(
                'Pengurus',
                'tambah',
                "Menjadikan anggota {$existingUser->name} sebagai pengurus ({$divisi} - {$jabatan}, Angkatan {$angkatan})",
                $request->user()
            );

            return back()->with('success', "Akun {$existingUser->name} berhasil ditugaskan sebagai pengurus divisi {$divisi}!");
        }

        // New User creation
        $username = ! empty($validated['username'])
            ? strtolower(trim($validated['username']))
            : CredentialGeneratorService::generateUsername($validated['name']);

        // Ensure username is strictly unique
        $baseUsername = $username;
        $counter = 1;
        while (User::withTrashed()->where('username', $username)->exists()) {
            $username = $baseUsername.$counter;
            $counter++;
        }

        $password = ! empty($validated['password'])
            ? $validated['password']
            : CredentialGeneratorService::generatePassword();

        $newUser = User::create([
            'name' => $validated['name'],
            'username' => $username,
            'email' => $email,
            'password' => Hash::make($password),
            'initial_password' => $password,
            'role' => $targetRole,
            'no_hp' => $noHp,
            'avatar_url' => $uploadedAvatarUrl,
        ]);

        AnggotaProfile::create(array_merge(['user_id' => $newUser->id], $profilePayload));

        ActivityLogger::log(
            'Pengurus',
            'tambah',
            "Menambahkan data pengurus baru: {$newUser->name} ({$divisi} - {$jabatan}, Angkatan {$angkatan}, Status: {$status})",
            $request->user()
        );

        return back()->with('success', "Pengurus baru {$newUser->name} (@{$newUser->username}) berhasil ditambahkan!");
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        $this->authorizeManage($request->user());

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255'],
            'no_hp' => ['nullable', 'string', 'max:20'],
            'divisi' => ['required', 'string'],
            'jabatan' => ['required', 'string', 'max:100'],
            'kelas' => ['nullable', 'string', 'max:50'],
            'jurusan' => ['required', 'string', 'max:120'],
            'angkatan' => ['nullable', 'string', 'max:50'],
            'angkatan_fktp' => ['nullable', 'integer', 'min:1', 'max:999'],
            'angkatan_sekolah' => ['nullable', 'integer', 'min:51', 'max:999'],
            'tahun_kelulusan' => ['nullable', 'integer', 'min:2026', 'max:2110'],
            'tanggal_lahir' => ['nullable', 'date', 'before_or_equal:today'],
            'keahlian' => ['nullable', 'string', 'max:300'],
            'status' => ['nullable', 'string', 'in:aktif,pasif,lengser'],
            'password' => ['nullable', 'string', 'min:6'],
            'foto' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'hapus_foto' => ['nullable', 'boolean'],
        ], [
            'name.required' => 'Nama lengkap pengurus wajib diisi.',
            'email.required' => 'Alamat email wajib diisi.',
            'email.email' => 'Format alamat email tidak valid.',
            'divisi.required' => 'Divisi pengurus wajib dipilih.',
            'jabatan.required' => 'Jabatan pengurus wajib dipilih.',
            'jurusan.required' => 'Jurusan wajib dipilih.',
            'angkatan_sekolah.min' => 'Angkatan sekolah minimal dimulai dari 51.',
            'tahun_kelulusan.integer' => 'Tahun kelulusan harus berupa angka tahun.',
            'tahun_kelulusan.min' => 'Tahun kelulusan minimal 2026.',
            'tahun_kelulusan.max' => 'Tahun kelulusan maksimal 2110.',
            'tanggal_lahir.date' => 'Tanggal lahir harus berupa tanggal yang valid.',
            'tanggal_lahir.before_or_equal' => 'Tanggal lahir tidak boleh di masa depan.',
            'password.min' => 'Password minimal harus 6 karakter.',
            'foto.image' => 'Berkas foto harus berupa gambar.',
            'foto.mimes' => 'Format foto harus JPG, PNG, atau WEBP.',
            'foto.max' => 'Ukuran foto maksimal 5 MB.',
        ]);

        $email = strtolower(trim($validated['email']));

        // Check if another user already has this email
        $duplicate = User::withTrashed()
            ->where('email', $email)
            ->where('id', '!=', $user->id)
            ->exists();

        if ($duplicate) {
            return back()->withErrors(['email' => 'Alamat email ini sudah digunakan oleh akun lain.'])->withInput();
        }

        $rawDivisi = trim($validated['divisi']);
        $divisi = ucfirst(strtolower($rawDivisi));
        $validDivisi = ['Media', 'Acara', 'Pendidikan', 'Humas', 'Inti'];
        if (! in_array($divisi, $validDivisi, true)) {
            $divisi = 'Media';
        }

        $jabatan = trim($validated['jabatan']);
        $kelas = ! empty($validated['kelas']) ? trim($validated['kelas']) : ($user->anggotaProfile?->kelas ?: '-');
        $jurusan = trim($validated['jurusan']);
        $angkatanSekolah = ! empty($validated['angkatan_sekolah'])
            ? (int) $validated['angkatan_sekolah']
            : (! empty($validated['angkatan']) && is_numeric($validated['angkatan'])
                ? max(51, (int) $validated['angkatan'])
                : ($user->anggotaProfile?->angkatan_sekolah ?? 51));
        $angkatanFktp = array_key_exists('angkatan_fktp', $validated) && $validated['angkatan_fktp'] !== null && $validated['angkatan_fktp'] !== ''
            ? (int) $validated['angkatan_fktp']
            : null;
        $angkatan = (string) $angkatanSekolah;
        $tahunAngkatan = 2026 + ($angkatanSekolah - 51);
        $tahunKelulusan = array_key_exists('tahun_kelulusan', $validated) && $validated['tahun_kelulusan'] !== null && $validated['tahun_kelulusan'] !== ''
            ? (int) $validated['tahun_kelulusan']
            : $user->anggotaProfile?->tahun_kelulusan;

        $isKoangJabatan = str_contains(strtolower($jabatan), 'koang') || str_contains(strtolower($jabatan), 'koordinator angkatan');
        if ($isKoangJabatan) {
            if (! $request->user()->isAdmin()) {
                abort(403, 'Hanya Admin yang berwenang menetapkan jabatan Koordinator Angkatan (Koang).');
            }
            if ($divisi !== 'Inti' || $angkatanSekolah !== 51 || ($angkatanFktp !== null && $angkatanFktp !== 1)) {
                return back()
                    ->withErrors(['jabatan' => 'Jabatan Koordinator Angkatan (Koang) hanya diperbolehkan untuk Divisi Inti Angkatan 1 (@51).'])
                    ->withInput();
            }
            $angkatanFktp = 1;
        }

        $tanggalLahir = ! empty($validated['tanggal_lahir']) ? $validated['tanggal_lahir'] : null;
        $keahlian = ! empty($validated['keahlian']) ? trim($validated['keahlian']) : null;
        $status = ! empty($validated['status']) ? $validated['status'] : ($user->anggotaProfile?->status ?? 'aktif');
        $noHp = ! empty($validated['no_hp']) ? trim($validated['no_hp']) : null;

        $user->name = $validated['name'];
        $user->email = $email;
        $user->no_hp = $noHp;
        // Pengurus Inti otomatis Admin, divisi lainnya tetap Pengurus biasa
        if ($user->id !== $request->user()->id && $user->email !== 'tiarazafirap@gmail.com') {
            $user->role = $divisi === 'Inti' ? Role::Admin : Role::Pengurus;
        }

        if ($request->hasFile('foto')) {
            $this->deleteLocalAvatar($user->avatar_url);
            $storedPath = $request->file('foto')->store('avatars', 'public');
            $user->avatar_url = '/storage/'.$storedPath;
        } elseif ($request->boolean('hapus_foto')) {
            $this->deleteLocalAvatar($user->avatar_url);
            $user->avatar_url = null;
        }

        if (! empty($validated['password'])) {
            $user->password = Hash::make($validated['password']);
            $user->initial_password = $validated['password'];
        }
        $user->save();

        $user->anggotaProfile()->updateOrCreate(
            ['user_id' => $user->id],
            [
                'divisi' => $divisi,
                'jabatan' => $jabatan,
                'kelas' => $kelas,
                'jurusan' => $jurusan,
                'status' => $status,
                'angkatan' => $angkatan,
                'angkatan_fktp' => $angkatanFktp,
                'angkatan_sekolah' => $angkatanSekolah,
                'tahun_angkatan' => $tahunAngkatan,
                'tahun_kelulusan' => $tahunKelulusan,
                'tanggal_lahir' => $tanggalLahir,
                'keahlian' => $keahlian,
            ]
        );

        ActivityLogger::log(
            'Pengurus',
            'edit',
            "Memperbarui data pengurus: {$user->name} ({$divisi} - {$jabatan}, Status: {$status})",
            $request->user()
        );

        return back()->with('success', "Data pengurus {$user->name} berhasil diperbarui!");
    }

    /**
     * Ubah status keaktifan pengurus (Aktif / Pasif / Lengser).
     * Pengurus pasif akunnya dinonaktifkan dan membutuhkan persetujuan Admin/Divisi Inti/Ketua untuk diaktifkan kembali.
     */
    public function updateStatus(Request $request, User $user): RedirectResponse
    {
        $this->authorizeManage($request->user());

        $validated = $request->validate([
            'status' => ['required', 'string', 'in:aktif,pasif,lengser'],
        ], [
            'status.required' => 'Status pengurus wajib dipilih.',
            'status.in' => 'Pilihan status tidak valid (aktif, pasif, atau lengser).',
        ]);

        $oldStatus = $user->anggotaProfile?->status ?? 'aktif';
        $newStatus = $validated['status'];

        $user->anggotaProfile()->updateOrCreate(
            ['user_id' => $user->id],
            ['status' => $newStatus]
        );

        $statusLabel = match ($newStatus) {
            'aktif' => 'Aktif (Akun Diaktifkan)',
            'pasif' => 'Pasif (Akun Dinonaktifkan)',
            'lengser' => 'Lengser (Masa Bakti Selesai)',
            default => ucfirst($newStatus),
        };

        ActivityLogger::log(
            'Pengurus',
            'edit',
            "Mengubah status keaktifan pengurus {$user->name} dari {$oldStatus} menjadi {$newStatus}.",
            $request->user()
        );

        return back()->with('success', "Status pengurus {$user->name} berhasil diubah menjadi {$statusLabel}!");
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        $this->authorizeManage($request->user());

        // Protect superadmin account from deletion
        if ($user->username === 'zafiradminuy' || $user->id === $request->user()->id) {
            return back()->with('error', 'Akun admin utama tidak boleh dihapus.');
        }

        $name = $user->name;
        $user->delete();

        ActivityLogger::log(
            'Pengurus',
            'hapus_ke_tong_sampah',
            "Memindahkan pengurus {$name} ke tong sampah.",
            $request->user()
        );

        return back()->with('success', "Data pengurus {$name} berhasil dipindahkan ke Tong Sampah.");
    }

    public function restore(Request $request, int $id): RedirectResponse
    {
        $this->authorizeManage($request->user());

        $user = $this->scopePengurus(User::ownedTrash($request->user()->id))->findOrFail($id);
        $name = $user->name;
        $user->restore();

        ActivityLogger::log(
            'Pengurus',
            'pulihkan',
            "Memulihkan pengurus {$name} dari tong sampah.",
            $request->user()
        );

        return back()->with('success', "Data pengurus {$name} berhasil dipulihkan!");
    }

    public function forceDelete(Request $request, int $id): RedirectResponse
    {
        $this->authorizeManage($request->user());

        $user = $this->scopePengurus(User::ownedTrash($request->user()->id))->findOrFail($id);
        if ($user->username === 'zafiradminuy') {
            return back()->with('error', 'Akun admin utama tidak boleh dihapus permanen.');
        }

        $name = $user->name;
        $this->deleteLocalAvatar($user->avatar_url);
        $user->anggotaProfile()?->delete();
        $user->forceDelete();

        ActivityLogger::log(
            'Pengurus',
            'hapus_permanen',
            "Menghapus permanen data pengurus {$name}.",
            $request->user()
        );

        return back()->with('success', "Data pengurus {$name} berhasil dihapus permanen.");
    }

    /**
     * Download import template in CSV (Excel) or DOCX format.
     */
    public function template(Request $request): StreamedResponse
    {
        $format = $request->query('format', 'csv');

        return ImportParserService::downloadTemplate('pengurus', $format);
    }

    /**
     * Import pengurus from Excel (.xlsx, .csv) or Docs (.docx).
     */
    public function import(Request $request): RedirectResponse
    {
        $this->authorizeManage($request->user());

        $request->validate([
            'file' => ['required', 'file', 'mimes:xlsx,csv,txt,docx,doc', 'max:5120'],
        ], [
            'file.required' => 'Berkas impor wajib diunggah.',
            'file.mimes' => 'Format berkas harus .xlsx, .csv, atau .docx.',
            'file.max' => 'Ukuran berkas maksimal 5 MB.',
        ]);

        $rows = ImportParserService::parse($request->file('file'));

        if (empty($rows)) {
            return back()->with('error', 'Tidak ada baris data yang valid ditemukan dalam berkas.');
        }

        $importedCount = 0;
        $validDivisi = ['Media', 'Acara', 'Pendidikan', 'Humas', 'Inti'];

        $cleanVal = function (?string $val): ?string {
            if ($val === null) {
                return null;
            }
            $trimmed = trim($val);
            if (in_array(strtolower($trimmed), ['-', '--', 'n/a', 'tidak ada', 'null', 'none', ''])) {
                return null;
            }

            return $trimmed;
        };

        foreach ($rows as $row) {
            $name = $cleanVal($row['name'] ?? $row['nama'] ?? $row['nama_lengkap'] ?? null);
            if (empty($name)) {
                continue;
            }

            $rawDivisi = $cleanVal($row['divisi'] ?? 'Media') ?? 'Media';
            $divisi = ucfirst($rawDivisi);
            if (! in_array($divisi, $validDivisi)) {
                $divisi = 'Media';
            }

            $jabatan = $cleanVal($row['jabatan'] ?? null);
            if (empty($jabatan)) {
                $jabatan = $divisi === 'Inti' ? 'Anggota Inti' : 'Anggota Divisi';
            }

            $rawEmail = $cleanVal($row['email'] ?? $row['surel'] ?? null);
            $email = null;
            if ($rawEmail !== null && filter_var($rawEmail, FILTER_VALIDATE_EMAIL)) {
                if (! User::where('email', $rawEmail)->exists()) {
                    $email = strtolower($rawEmail);
                }
            }

            $username = CredentialGeneratorService::generateUsername($name);
            while (User::where('username', $username)->exists()) {
                $username = CredentialGeneratorService::generateUsername($name).rand(10, 999);
            }

            $password = CredentialGeneratorService::generatePassword();
            $noHp = $cleanVal($row['no_hp'] ?? $row['whatsapp'] ?? null);
            $kelas = $cleanVal($row['kelas'] ?? null) ?? 'XI MIPA 1';
            $jurusan = $cleanVal($row['jurusan'] ?? null) ?? 'MIPA';

            $user = User::create([
                'name' => $name,
                'username' => $username,
                'email' => $email,
                'password' => Hash::make($password),
                'initial_password' => $password,
                'role' => $divisi === 'Inti' ? Role::Admin : Role::Pengurus,
                'no_hp' => $noHp,
            ]);

            AnggotaProfile::create([
                'user_id' => $user->id,
                'divisi' => $divisi,
                'jabatan' => $jabatan,
                'kelas' => $kelas,
                'jurusan' => $jurusan,
                'status' => 'aktif',
                'angkatan' => date('Y').'/'.(date('Y') + 1),
            ]);

            $importedCount++;
        }

        ActivityLogger::log(
            'Pengurus',
            'tambah',
            "Mengimpor {$importedCount} data pengurus dari berkas.",
            $request->user()
        );

        return back()->with('success', "Berhasil mengimpor {$importedCount} data pengurus ke sistem!");
    }

    /**
     * Export pengurus list to CSV (Excel) format.
     */
    public function exportExcel(Request $request): StreamedResponse
    {
        $this->authorizeView($request->user());

        $divisiFilter = $request->query('divisi');
        $query = $this->scopePengurus(User::with('anggotaProfile'));

        if ($divisiFilter) {
            $query->whereHas('anggotaProfile', fn ($q) => $q->where('divisi', $divisiFilter));
        }

        $pengurus = $query->orderBy('name')->get();
        $sort = $request->query('sort', 'name_asc');
        match ($sort) {
            'name_asc' => $query->orderBy('name', 'asc'),
            'name_desc' => $query->orderBy('name', 'desc'),
            'oldest' => $query->oldest(),
            'divisi_asc' => $query->orderBy(AnggotaProfile::select('divisi')->whereColumn('anggota_profiles.user_id', 'users.id'), 'asc'),
            'divisi_desc' => $query->orderBy(AnggotaProfile::select('divisi')->whereColumn('anggota_profiles.user_id', 'users.id'), 'desc'),
            'status' => $query->orderBy(AnggotaProfile::select('status')->whereColumn('anggota_profiles.user_id', 'users.id'), 'asc'),
            default => $query->orderBy('name', 'asc'),
        };

        $pengurus = $query->get();
        $filename = 'data_pengurus_fktp_'.date('Ymd_His').'.csv';

        return response()->streamDownload(function () use ($pengurus) {
            $handle = fopen('php://output', 'w');
            fwrite($handle, "\xEF\xBB\xBF"); // UTF-8 BOM

            fputcsv($handle, ['No', 'Nama Lengkap', 'Username', 'Email', 'No. WhatsApp', 'Divisi', 'Jabatan', 'Kelas', 'Jurusan', 'Status'], ';');

            foreach ($pengurus as $idx => $p) {
                fputcsv($handle, [
                    $idx + 1,
                    $p->name,
                    $p->username ?? '-',
                    $p->email,
                    $p->no_hp ?? '-',
                    $p->anggotaProfile?->divisi ?? '-',
                    $p->anggotaProfile?->jabatan ?? '-',
                    $p->anggotaProfile?->kelas ?? '-',
                    $p->anggotaProfile?->jurusan ?? '-',
                    $p->anggotaProfile?->status ?? 'Aktif',
                ], ';');
            }
            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
        ]);
    }

    /**
     * Export pengurus list to downloadable PDF file.
     */
    public function exportPdf(Request $request)
    {
        $this->authorizeView($request->user());

        $divisiFilter = $request->query('divisi');
        $query = $this->scopePengurus(User::with('anggotaProfile'));

        if ($divisiFilter) {
            $query->whereHas('anggotaProfile', fn ($q) => $q->where('divisi', $divisiFilter));
        }

        $pengurus = $query->orderBy('name')->get();
        $sort = $request->query('sort', 'name_asc');
        match ($sort) {
            'name_asc' => $query->orderBy('name', 'asc'),
            'name_desc' => $query->orderBy('name', 'desc'),
            'oldest' => $query->oldest(),
            'divisi_asc' => $query->orderBy(AnggotaProfile::select('divisi')->whereColumn('anggota_profiles.user_id', 'users.id'), 'asc'),
            'divisi_desc' => $query->orderBy(AnggotaProfile::select('divisi')->whereColumn('anggota_profiles.user_id', 'users.id'), 'desc'),
            'status' => $query->orderBy(AnggotaProfile::select('status')->whereColumn('anggota_profiles.user_id', 'users.id'), 'asc'),
            default => $query->orderBy('name', 'asc'),
        };

        $pengurus = $query->get();

        $pdf = Pdf::loadView('pdf.pengurus', [
            'pengurusList' => $pengurus,
            'divisiFilter' => $divisiFilter,
            'generatedAt' => now()->translatedFormat('d F Y, H:i'),
            'officerName' => $request->user()->name,
        ]);

        $pdf->setPaper('A4', 'portrait');

        return $pdf->download('Struktur-Pengurus-FKTP-'.date('Ymd-His').'.pdf');
    }
}
