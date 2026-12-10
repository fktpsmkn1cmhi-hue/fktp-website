<?php

namespace App\Http\Controllers\Dashboard;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Models\AnggotaProfile;
use App\Models\Angkatan;
use App\Models\Jurusan;
use App\Models\PendaftaranCalonAnggota;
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

class AnggotaDashboardController extends Controller
{
    private function authorizeManage(User $user): void
    {
        if (! $user->isAdmin() && ! $user->isPengurusInti()) {
            abort(403, 'Akses terbatas. Hanya Admin dan Pengurus Inti yang berwenang mengelola data anggota.');
        }
    }

    private function authorizeExport(User $user): void
    {
        if (! $user->isAdmin() && ! $user->isPengurusInti() && ! $user->isMentor()) {
            abort(403, 'Akses terbatas. Pengurus divisi selain Inti tidak berwenang mengekspor data anggota.');
        }
    }

    public function index(Request $request): Response
    {
        $user = $request->user();
        $userRole = is_string($user->role) ? $user->role : $user->role->value;

        if ($userRole === 'anggota') {
            abort(403, 'Akses direktori anggota terbatas.');
        }

        $canManage = $user->isAdmin() || $user->isPengurusInti();
        $canExport = $canManage || $user->isMentor();
        $showTrash = $canManage ? $request->boolean('trash') : false;

        $roleFilter = $request->query('role');
        $divisiFilter = $request->query('divisi');
        $search = $request->query('search');

        $query = User::has('anggotaProfile')->with('anggotaProfile');

        if ($showTrash) {
            $query->ownedTrash($request->user()->id)->latest('deleted_at');
        }

        if ($roleFilter && in_array($roleFilter, ['admin', 'pengurus', 'mentor', 'anggota'])) {
            $query->where('role', $roleFilter);
        }

        if ($divisiFilter) {
            $query->whereHas('anggotaProfile', function ($q) use ($divisiFilter) {
                $q->where('divisi', 'like', "%{$divisiFilter}%");
            });
        }

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('username', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhereHas('anggotaProfile', function ($sub) use ($search) {
                        $sub->where('kelas', 'like', "%{$search}%")
                            ->orWhere('jurusan', 'like', "%{$search}%")
                            ->orWhere('divisi', 'like', "%{$search}%")
                            ->orWhere('jabatan', 'like', "%{$search}%");
                    });
            });
        }

        $sort = $request->query('sort', 'latest');
        match ($sort) {
            'name_asc' => $query->orderBy('name', 'asc'),
            'name_desc' => $query->orderBy('name', 'desc'),
            'oldest' => $query->oldest(),
            'kelas_asc' => $query->orderBy(AnggotaProfile::select('kelas')->whereColumn('anggota_profiles.user_id', 'users.id'), 'asc'),
            'kelas_desc' => $query->orderBy(AnggotaProfile::select('kelas')->whereColumn('anggota_profiles.user_id', 'users.id'), 'desc'),
            default => $query->latest(),
        };

        $anggotaList = $query->paginate(10)->withQueryString();
        $trashCount = User::ownedTrash($request->user()->id)->where('role', 'anggota')->count();

        $stats = [
            'total_anggota' => User::where('role', Role::Anggota)->has('anggotaProfile')->count(),
            'total_pengurus' => User::where('role', Role::Pengurus)->count(),
            'total_mentor' => User::where('role', Role::Mentor)->count(),
            'total_keseluruhan' => User::has('anggotaProfile')->count(),
        ];

        return Inertia::render('Dashboard/Anggota/Index', [
            'anggotaList' => $anggotaList,
            'stats' => $stats,
            'filters' => [
                'role' => $roleFilter,
                'divisi' => $divisiFilter,
                'search' => $search,
                'sort' => $sort,
            ],
            'canManage' => $canManage,
            'canExport' => $canExport,
            'showTrash' => $showTrash,
            'trashCount' => $trashCount,
            'angkatanOptions' => Angkatan::options()->values(),
            'jurusanOptions' => Jurusan::options()->values(),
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
            'name' => ['required', 'string', 'min:2', 'max:255'],
            'email' => ['nullable', 'string', 'email', 'max:255', 'unique:users,email'],
            'username' => ['nullable', 'string', 'max:50', 'unique:users,username'],
            'no_hp' => ['nullable', 'string', 'max:20'],
            'kelas' => ['nullable', 'string', 'max:50'],
            'jurusan' => ['required', 'string', 'max:120'],
            'jabatan' => ['nullable', 'string', 'max:100'],
            'tanggal_lahir' => ['nullable', 'date', 'before_or_equal:today'],
            'angkatan_fktp' => ['nullable', 'integer', 'min:1', 'max:999'],
            'angkatan_sekolah' => ['required', 'integer', 'min:51', 'max:999'],
            'tahun_kelulusan' => ['required', 'integer', 'min:2026', 'max:2110'],
            'keahlian' => ['nullable', 'string', 'max:300'],
            'password' => ['nullable', 'string', 'min:6'],
            'foto' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ], [
            'name.required' => 'Nama lengkap wajib diisi.',
            'jurusan.required' => 'Jurusan wajib dipilih.',
            'tanggal_lahir.date' => 'Tanggal lahir harus berupa tanggal yang valid.',
            'tanggal_lahir.before_or_equal' => 'Tanggal lahir tidak boleh di masa depan.',
            'angkatan_fktp.required' => 'Angkatan FKTP wajib dipilih.',
            'angkatan_fktp.min' => 'Angkatan FKTP minimal 1.',
            'angkatan_sekolah.required' => 'Angkatan sekolah wajib dipilih.',
            'angkatan_sekolah.min' => 'Angkatan sekolah harus dimulai dari minimal 51.',
            'tahun_kelulusan.required' => 'Tahun kelulusan wajib diisi.',
            'tahun_kelulusan.min' => 'Tahun kelulusan minimal 2026.',
            'password.min' => 'Password minimal 6 karakter.',
            'foto.image' => 'Berkas foto harus berupa gambar.',
            'foto.mimes' => 'Format foto harus JPG, PNG, atau WEBP.',
            'foto.max' => 'Ukuran foto maksimal 5 MB.',
        ]);

        $cleanVal = function (?string $val): ?string {
            if ($val === null) {
                return null;
            }
            $t = trim($val);
            if ($t === '' || in_array(strtolower($t), ['-', '--', '---', 'n/a', 'na', 'none', 'null', 'tidak ada', 'kosong', 'tdk ada', 'tidak', '- '])) {
                return null;
            }

            return $t;
        };

        $email = $cleanVal($validated['email'] ?? null);
        $noHp = $cleanVal($validated['no_hp'] ?? null);

        $username = $validated['username'] ?? CredentialGeneratorService::generateUsername($validated['name']);
        $baseUsername = $username;
        $counter = 1;
        while (User::where('username', $username)->exists()) {
            $username = $baseUsername.$counter;
            $counter++;
        }

        $password = ! empty($validated['password'])
            ? $validated['password']
            : CredentialGeneratorService::generatePassword();

        $uploadedAvatarUrl = null;
        if ($request->hasFile('foto')) {
            $storedPath = $request->file('foto')->store('avatars', 'public');
            $uploadedAvatarUrl = '/storage/'.$storedPath;
        }

        $newUser = User::create([
            'name' => $validated['name'],
            'username' => $username,
            'email' => $email,
            'password' => Hash::make($password),
            'initial_password' => $password,
            'role' => Role::Anggota,
            'no_hp' => $noHp,
            'avatar_url' => $uploadedAvatarUrl,
        ]);

        $angkatanFktp = ! empty($validated['angkatan_fktp']) ? (int) $validated['angkatan_fktp'] : null;
        $angkatanSekolah = (int) $validated['angkatan_sekolah'];
        $tahunKelulusan = (int) $validated['tahun_kelulusan'];
        $angkatanLabel = Angkatan::formatLabel($angkatanFktp, $angkatanSekolah);

        if ($angkatanFktp !== null) {
            Angkatan::firstOrCreate(
                ['angkatan_fktp' => $angkatanFktp],
                [
                    'angkatan_sekolah' => $angkatanSekolah,
                    'tahun' => max(2026, $tahunKelulusan - 3),
                    'tahun_kelulusan' => $tahunKelulusan,
                ]
            );
        }

        AnggotaProfile::create([
            'user_id' => $newUser->id,
            'kelas' => ! empty($validated['kelas']) ? trim($validated['kelas']) : '-',
            'jurusan' => $validated['jurusan'],
            'divisi' => null,
            'jabatan' => ! empty($validated['jabatan']) ? trim($validated['jabatan']) : 'Anggota',
            'tanggal_lahir' => $validated['tanggal_lahir'] ?? null,
            'keahlian' => ! empty($validated['keahlian']) ? trim($validated['keahlian']) : null,
            'minat_bakat' => null,
            'status' => 'aktif',
            'angkatan' => $angkatanLabel,
            'angkatan_fktp' => $angkatanFktp,
            'angkatan_sekolah' => $angkatanSekolah,
            'tahun_angkatan' => max(2026, $tahunKelulusan - 3),
            'tahun_kelulusan' => $tahunKelulusan,
        ]);

        ActivityLogger::log(
            'Anggota',
            'tambah',
            "Menambahkan anggota baru: {$newUser->name} (@{$newUser->username})",
            $request->user()
        );

        return back()->with('success', "Anggota baru {$newUser->name} berhasil ditambahkan!");
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        $this->authorizeManage($request->user());

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:255'],
            'email' => ['nullable', 'string', 'email', 'max:255', 'unique:users,email,'.$user->id],
            'no_hp' => ['nullable', 'string', 'max:20'],
            'kelas' => ['nullable', 'string', 'max:50'],
            'jurusan' => ['required', 'string', 'max:120'],
            'jabatan' => ['nullable', 'string', 'max:100'],
            'tanggal_lahir' => ['nullable', 'date', 'before_or_equal:today'],
            'angkatan_fktp' => ['nullable', 'integer', 'min:1', 'max:999'],
            'angkatan_sekolah' => ['required', 'integer', 'min:51', 'max:999'],
            'tahun_kelulusan' => ['required', 'integer', 'min:2026', 'max:2110'],
            'keahlian' => ['nullable', 'string', 'max:300'],
            'password' => ['nullable', 'string', 'min:6'],
            'foto' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'hapus_foto' => ['nullable', 'boolean'],
        ], [
            'name.required' => 'Nama lengkap wajib diisi.',
            'jurusan.required' => 'Jurusan wajib dipilih.',
            'tanggal_lahir.date' => 'Tanggal lahir harus berupa tanggal yang valid.',
            'tanggal_lahir.before_or_equal' => 'Tanggal lahir tidak boleh di masa depan.',
            'angkatan_fktp.required' => 'Angkatan FKTP wajib dipilih.',
            'angkatan_fktp.min' => 'Angkatan FKTP minimal 1.',
            'angkatan_sekolah.required' => 'Angkatan sekolah wajib dipilih.',
            'angkatan_sekolah.min' => 'Angkatan sekolah harus dimulai dari minimal 51.',
            'tahun_kelulusan.required' => 'Tahun kelulusan wajib diisi.',
            'tahun_kelulusan.min' => 'Tahun kelulusan minimal 2026.',
            'password.min' => 'Password minimal 6 karakter.',
            'foto.image' => 'Berkas foto harus berupa gambar.',
            'foto.mimes' => 'Format foto harus JPG, PNG, atau WEBP.',
            'foto.max' => 'Ukuran foto maksimal 5 MB.',
        ]);

        $cleanVal = function (?string $val): ?string {
            if ($val === null) {
                return null;
            }
            $t = trim($val);
            if ($t === '' || in_array(strtolower($t), ['-', '--', '---', 'n/a', 'na', 'none', 'null', 'tidak ada', 'kosong', 'tdk ada', 'tidak', '- '])) {
                return null;
            }

            return $t;
        };

        $user->name = $validated['name'];
        $user->email = $cleanVal($validated['email'] ?? null);
        $user->no_hp = $cleanVal($validated['no_hp'] ?? null);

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

        $angkatanFktp = ! empty($validated['angkatan_fktp']) ? (int) $validated['angkatan_fktp'] : null;
        $angkatanSekolah = (int) $validated['angkatan_sekolah'];
        $tahunKelulusan = (int) $validated['tahun_kelulusan'];
        $angkatanLabel = Angkatan::formatLabel($angkatanFktp, $angkatanSekolah);

        if ($angkatanFktp !== null) {
            Angkatan::firstOrCreate(
                ['angkatan_fktp' => $angkatanFktp],
                [
                    'angkatan_sekolah' => $angkatanSekolah,
                    'tahun' => max(2026, $tahunKelulusan - 3),
                    'tahun_kelulusan' => $tahunKelulusan,
                ]
            );
        }

        $profilePayload = [
            'kelas' => ! empty($validated['kelas']) ? trim($validated['kelas']) : ($user->anggotaProfile?->kelas ?? '-'),
            'jurusan' => $validated['jurusan'],
            'jabatan' => ! empty($validated['jabatan']) ? trim($validated['jabatan']) : ($user->anggotaProfile?->jabatan ?? 'Anggota'),
            'tanggal_lahir' => array_key_exists('tanggal_lahir', $validated) ? $validated['tanggal_lahir'] : $user->anggotaProfile?->tanggal_lahir,
            'keahlian' => array_key_exists('keahlian', $validated) ? ($validated['keahlian'] ? trim($validated['keahlian']) : null) : $user->anggotaProfile?->keahlian,
            'angkatan' => $angkatanLabel,
            'angkatan_fktp' => $angkatanFktp,
            'angkatan_sekolah' => $angkatanSekolah,
            'tahun_angkatan' => max(2026, $tahunKelulusan - 3),
            'tahun_kelulusan' => $tahunKelulusan,
        ];

        if ($user->anggotaProfile) {
            $user->anggotaProfile->update($profilePayload);
        } else {
            AnggotaProfile::create(array_merge([
                'user_id' => $user->id,
                'divisi' => null,
                'minat_bakat' => null,
                'status' => 'aktif',
            ], $profilePayload));
        }

        ActivityLogger::log(
            'Anggota',
            'edit',
            "Memperbarui data anggota: {$user->name}",
            $request->user()
        );

        return back()->with('success', "Data anggota {$user->name} berhasil diperbarui!");
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        $this->authorizeManage($request->user());

        $name = $user->name;
        PendaftaranCalonAnggota::where('user_id', $user->id)->delete();
        $user->delete();

        ActivityLogger::log(
            'Anggota',
            'hapus_ke_tong_sampah',
            "Memindahkan anggota {$name} ke tong sampah.",
            $request->user()
        );

        return back()->with('success', "Anggota {$name} berhasil dipindahkan ke Tong Sampah.");
    }

    public function restore(Request $request, int $id): RedirectResponse
    {
        $this->authorizeManage($request->user());

        $user = User::ownedTrash($request->user()->id)->findOrFail($id);
        $name = $user->name;
        $user->restore();
        PendaftaranCalonAnggota::ownedTrash($request->user()->id)->where('user_id', $user->id)->restore();

        ActivityLogger::log(
            'Anggota',
            'pulihkan',
            "Memulihkan anggota {$name} dari tong sampah.",
            $request->user()
        );

        return back()->with('success', "Anggota {$name} berhasil dipulihkan!");
    }

    public function forceDelete(Request $request, int $id): RedirectResponse
    {
        $this->authorizeManage($request->user());

        $user = User::ownedTrash($request->user()->id)->findOrFail($id);
        $name = $user->name;
        $this->deleteLocalAvatar($user->avatar_url);
        $user->anggotaProfile()?->delete();
        PendaftaranCalonAnggota::where('user_id', $user->id)->forceDelete();
        $user->anggotaProfile()?->forceDelete();
        $user->forceDelete();

        ActivityLogger::log(
            'Anggota',
            'hapus_permanen',
            "Menghapus permanen anggota {$name}.",
            $request->user()
        );

        return back()->with('success', "Anggota {$name} berhasil dihapus permanen.");
    }

    /**
     * Download template for importing members.
     */
    public function template(Request $request): StreamedResponse
    {
        $this->authorizeManage($request->user());

        $format = $request->query('format', 'csv');

        return ImportParserService::downloadTemplate('anggota', $format);
    }

    /**
     * Import members from Excel (.xlsx, .csv) or Docs (.docx).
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
            return back()->with('error', 'Tidak ada baris data anggota yang valid ditemukan dalam berkas.');
        }

        $importedCount = 0;

        $cleanVal = function (?string $val): ?string {
            if ($val === null) {
                return null;
            }
            $trimmed = trim($val);
            if (in_array(strtolower($trimmed), ['-', '--', '—', '–', 'n/a', 'tidak ada', 'null', 'none', ''])) {
                return null;
            }

            return $trimmed;
        };

        foreach ($rows as $row) {
            $name = $cleanVal($row['name'] ?? $row['nama'] ?? $row['nama_lengkap'] ?? $row['nama_siswa'] ?? $row['full_name'] ?? null);
            if (empty($name)) {
                $values = array_values(array_filter($row, fn ($v) => trim((string) $v) !== ''));
                if (! empty($values)) {
                    $firstVal = trim((string) $values[0]);
                    if (! in_array(strtolower($firstVal), ['nama', 'nama lengkap', 'no', 'no.', 'name', 'full name', '-'])) {
                        $name = $firstVal;
                    }
                }
            }

            if (empty($name)) {
                continue;
            }

            $rawEmail = $cleanVal($row['email'] ?? $row['surel'] ?? $row['alamat_email'] ?? null);
            $email = null;
            if ($rawEmail !== null && filter_var($rawEmail, FILTER_VALIDATE_EMAIL)) {
                // If email is already in use by another account, leave as null to avoid collision
                if (! User::where('email', $rawEmail)->exists()) {
                    $email = strtolower($rawEmail);
                }
            }

            $username = CredentialGeneratorService::generateUsername($name);
            while (User::where('username', $username)->exists()) {
                $username = CredentialGeneratorService::generateUsername($name).rand(10, 999);
            }

            $rawPassword = $cleanVal($row['password'] ?? null);
            $password = ($rawPassword && strlen($rawPassword) >= 6) ? $rawPassword : CredentialGeneratorService::generatePassword();
            $noHp = $cleanVal($row['no_hp'] ?? $row['whatsapp'] ?? $row['no_whatsapp'] ?? $row['telepon'] ?? $row['hp'] ?? null);
            $jurusan = $cleanVal($row['jurusan'] ?? $row['program_studi'] ?? $row['prodi'] ?? null) ?? (Jurusan::first()?->label ?? 'Rekayasa Perangkat Lunak (RPL)');

            $rawFktpDigits = preg_replace('/[^0-9]/', '', (string) ($row['angkatan_fktp'] ?? $row['angkatan'] ?? ''));
            $angkatanFktp = ($rawFktpDigits !== '' && (int) $rawFktpDigits >= 1) ? (int) $rawFktpDigits : null;

            $rawSekolah = (int) preg_replace('/[^0-9]/', '', (string) ($row['angkatan_sekolah'] ?? '51'));
            $angkatanSekolah = $rawSekolah >= 51 ? $rawSekolah : 51;

            $rawLulus = (int) preg_replace('/[^0-9]/', '', (string) ($row['tahun_kelulusan'] ?? '2029'));
            $tahunKelulusan = ($rawLulus >= 2026 && $rawLulus <= 2110) ? $rawLulus : 2029;

            $angkatanLabel = Angkatan::formatLabel($angkatanFktp, $angkatanSekolah);

            if ($angkatanFktp !== null) {
                Angkatan::firstOrCreate(
                    ['angkatan_fktp' => $angkatanFktp],
                    [
                        'angkatan_sekolah' => $angkatanSekolah,
                        'tahun' => max(2026, $tahunKelulusan - 3),
                        'tahun_kelulusan' => $tahunKelulusan,
                    ]
                );
            }

            $user = User::create([
                'name' => $name,
                'username' => $username,
                'email' => $email,
                'password' => Hash::make($password),
                'initial_password' => $password,
                'role' => Role::Anggota,
                'no_hp' => $noHp,
            ]);

            AnggotaProfile::create([
                'user_id' => $user->id,
                'kelas' => '-',
                'jurusan' => $jurusan,
                'divisi' => null,
                'jabatan' => 'Anggota',
                'minat_bakat' => null,
                'status' => 'aktif',
                'angkatan' => $angkatanLabel,
                'angkatan_fktp' => $angkatanFktp,
                'angkatan_sekolah' => $angkatanSekolah,
                'tahun_angkatan' => max(2026, $tahunKelulusan - 3),
                'tahun_kelulusan' => $tahunKelulusan,
            ]);

            $importedCount++;
        }

        if ($importedCount === 0) {
            return back()->with('error', 'Tidak ada data anggota yang berhasil diimpor. Pastikan berkas memiliki baris data dan nama siswa terisi.');
        }

        ActivityLogger::log(
            'Anggota',
            'tambah',
            "Mengimpor {$importedCount} data anggota dari berkas.",
            $request->user()
        );

        return back()->with('success', "Berhasil mengimpor {$importedCount} data anggota ke sistem! Akun telah otomatis dibuat.");
    }

    /**
     * Query data anggota sesuai filter pencarian dan role.
     */
    protected function getFilteredAnggota(Request $request)
    {
        $roleFilter = $request->query('role');
        $search = $request->query('search');

        $query = User::has('anggotaProfile')->with('anggotaProfile');

        if ($roleFilter && in_array($roleFilter, ['admin', 'pengurus', 'mentor', 'anggota'])) {
            $query->where('role', $roleFilter);
        } else {
            $query->where('role', Role::Anggota->value);
        }

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('username', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhereHas('anggotaProfile', function ($sub) use ($search) {
                        $sub->where('kelas', 'like', "%{$search}%")
                            ->orWhere('jurusan', 'like', "%{$search}%");
                    });
            });
        }

        $sort = $request->query('sort', 'latest');
        match ($sort) {
            'name_asc' => $query->orderBy('name', 'asc'),
            'name_desc' => $query->orderBy('name', 'desc'),
            'oldest' => $query->oldest(),
            'kelas_asc' => $query->orderBy(AnggotaProfile::select('kelas')->whereColumn('anggota_profiles.user_id', 'users.id'), 'asc'),
            'kelas_desc' => $query->orderBy(AnggotaProfile::select('kelas')->whereColumn('anggota_profiles.user_id', 'users.id'), 'desc'),
            default => $query->latest(),
        };

        return $query->get();
    }

    /**
     * Ekspor daftar anggota ke file Excel (.csv).
     */
    public function exportExcel(Request $request): StreamedResponse
    {
        $this->authorizeExport($request->user());

        $anggotaList = $this->getFilteredAnggota($request);

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="Data-Anggota-FKTP-'.date('Ymd-His').'.csv"',
            'Pragma' => 'no-cache',
            'Cache-Control' => 'must-revalidate, post-check=0, pre-check=0',
            'Expires' => '0',
        ];

        return response()->stream(function () use ($anggotaList) {
            $output = fopen('php://output', 'w');
            fprintf($output, chr(0xEF).chr(0xBB).chr(0xBF)); // UTF-8 BOM

            fputcsv($output, [
                'No',
                'Nama Lengkap',
                'Kelas',
                'Jurusan',
                'Status',
            ], ';');

            foreach ($anggotaList as $index => $u) {
                $profile = $u->anggotaProfile;
                fputcsv($output, [
                    $index + 1,
                    $u->name,
                    $profile?->kelas ?? '-',
                    $profile?->jurusan ?? '-',
                    'Anggota '.ucfirst($profile?->status ?? 'Aktif'),
                ], ';');
            }

            fclose($output);
        }, 200, $headers);
    }

    /**
     * Ekspor daftar anggota ke dokumen PDF langsung unduh (.pdf).
     */
    public function exportPdf(Request $request)
    {
        $this->authorizeExport($request->user());

        $anggotaList = $this->getFilteredAnggota($request);
        $divisiFilter = $request->query('divisi');

        $pdf = Pdf::loadView('pdf.anggota', [
            'anggotaList' => $anggotaList,
            'divisiFilter' => $divisiFilter,
            'generatedAt' => now()->translatedFormat('d F Y, H:i'),
            'officerName' => $request->user()->name,
        ]);

        $pdf->setPaper('A4', 'portrait');

        return $pdf->download('Data-Anggota-FKTP-'.date('Ymd-His').'.pdf');
    }
}
