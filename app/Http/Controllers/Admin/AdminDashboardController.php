<?php

namespace App\Http\Controllers\Admin;

use App\Enums\Role;
use App\Enums\StatusPendaftaran;
use App\Http\Controllers\Controller;
use App\Models\AktivitasSistem;
use App\Models\AnggotaProfile;
use App\Models\Angkatan;
use App\Models\Jurusan;
use App\Models\Kegiatan;
use App\Models\LaporanKegiatan;
use App\Models\MateriKegiatan;
use App\Models\PendaftaranCalonAnggota;
use App\Models\Portofolio;
use App\Models\ProfileChangeRequest;
use App\Models\User;
use App\Services\ActivityLogger;
use App\Services\CredentialGeneratorService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class AdminDashboardController extends Controller
{
    public function index(): Response
    {
        $totalAnggota = User::whereIn('role', [Role::Anggota, Role::Pengurus])->count();
        $totalMentor = User::where('role', Role::Mentor)->count();
        $totalKegiatan = Kegiatan::count();
        $totalLaporan = LaporanKegiatan::count();
        $totalMateri = MateriKegiatan::count();

        $stats = [
            'laporan' => [
                'total' => $totalLaporan,
                'disetujui' => $totalLaporan,
                'menunggu' => 0,
            ],
            'materi' => [
                'total' => $totalMateri,
                'kategori' => $totalMateri > 0 ? (MateriKegiatan::latest()->first()?->judul ?? 'Modul Tersedia') : 'Belum Ada Modul',
                'validasi' => $totalMateri > 0 ? 'Tervalidasi' : '0 Modul',
            ],
            'kegiatan' => [
                'total' => $totalKegiatan,
                'total_anggota' => $totalAnggota,
                'total_mentor' => $totalMentor,
            ],
        ];

        $days = [
            ['hari' => 'Sen', 'nama' => 'Senin', 'tipe' => 'weekday', 'persen' => $totalAnggota > 0 ? 85 : 0],
            ['hari' => 'Sel', 'nama' => 'Selasa', 'tipe' => 'weekday', 'persen' => $totalAnggota > 0 ? 78 : 0],
            ['hari' => 'Rab', 'nama' => 'Rabu', 'tipe' => 'weekday', 'persen' => $totalAnggota > 0 ? 92 : 0],
            ['hari' => 'Kam', 'nama' => 'Kamis', 'tipe' => 'weekday', 'persen' => $totalAnggota > 0 ? 80 : 0],
            ['hari' => 'Jum', 'nama' => 'Jumat', 'tipe' => 'weekday', 'persen' => $totalAnggota > 0 ? 88 : 0],
            ['hari' => 'Sab', 'nama' => 'Sabtu', 'tipe' => 'weekend', 'persen' => $totalAnggota > 0 ? 96 : 0],
            ['hari' => 'Min', 'nama' => 'Minggu', 'tipe' => 'weekend', 'persen' => $totalAnggota > 0 ? 75 : 0],
        ];

        $kehadiranStatistik = array_map(function ($d) use ($totalAnggota) {
            $hadirCount = (int) round(($totalAnggota * $d['persen']) / 100);

            return [
                ...$d,
                'hadir_count' => $hadirCount,
                'label' => "{$hadirCount} orang hadir",
            ];
        }, $days);

        // Ambil aktivitas riil dari database (hingga 50 item untuk paginasi maks 10 per halaman)
        $realActivities = AktivitasSistem::with('user')->latest()->take(50)->get();

        if ($realActivities->isEmpty()) {
            // Seed aktivitas awal jika tabel baru
            ActivityLogger::log('Sistem', 'tambah', 'Inisialisasi sistem dashboard FKTP 2026.', null);
            $realActivities = AktivitasSistem::with('user')->latest()->take(50)->get();
        }

        $aktivitasTerbaru = $realActivities->map(function ($item) {
            $name = $item->user?->name ?? 'Sistem FKTP';
            $words = explode(' ', trim($name));
            $initials = count($words) >= 2
                ? strtoupper(substr($words[0], 0, 1).substr($words[1], 0, 1))
                : strtoupper(substr($name, 0, 2));

            $colorClasses = [
                'bg-blue-100 text-blue-700',
                'bg-sky-100 text-sky-700',
                'bg-indigo-100 text-indigo-700',
                'bg-teal-100 text-teal-700',
                'bg-emerald-100 text-emerald-700',
                'bg-purple-100 text-purple-700',
            ];
            $color = $colorClasses[abs(crc32($name)) % count($colorClasses)];

            $statusClass = match ($item->aksi) {
                'tambah' => 'bg-emerald-50 text-emerald-700 border-emerald-200/50',
                'edit' => 'bg-amber-50 text-amber-600 border-amber-200/50',
                'hapus_ke_tong_sampah', 'hapus_permanen' => 'bg-red-50 text-red-700 border-red-200/50',
                'pulihkan' => 'bg-blue-50 text-blue-700 border-blue-200/50',
                'konfirmasi' => 'bg-indigo-50 text-indigo-700 border-indigo-200/50',
                default => 'bg-slate-50 text-slate-700 border-slate-200/50',
            };

            $statusLabel = match ($item->aksi) {
                'tambah' => 'Ditambahkan',
                'edit' => 'Diperbarui',
                'hapus_ke_tong_sampah' => 'Tong Sampah',
                'pulihkan' => 'Dipulihkan',
                'hapus_permanen' => 'Dihapus',
                'konfirmasi' => 'Dikonfirmasi',
                default => ucfirst($item->aksi),
            };

            return [
                'id' => $item->id,
                'nama' => $name,
                'email' => $item->user?->email ?? '-',
                'inisial' => $initials,
                'bg_inisial' => $color,
                'agenda' => "[{$item->modul}] {$item->deskripsi}",
                'status' => $statusLabel,
                'status_class' => $statusClass,
                'waktu' => $item->created_at->locale('id')->diffForHumans(),
            ];
        })->toArray();

        $calonAnggotaPending = PendaftaranCalonAnggota::where('status', StatusPendaftaran::MenungguKonfirmasi)
            ->latest()
            ->take(5)
            ->get();

        // Hanya tampilkan akun yang mengajukan permintaan verifikasi atau sudah terverifikasi
        $usersForVerification = User::where('role', '!=', Role::Admin->value)
            ->where(function ($q) {
                $q->whereNotNull('verification_requested_at')
                    ->orWhere('is_verified', true);
            })
            ->with('anggotaProfile')
            ->orderByDesc('verification_requested_at')
            ->latest()
            ->take(50)
            ->get()
            ->map(fn (User $u) => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'role' => is_string($u->role) ? $u->role : $u->role->value,
                'is_verified' => (bool) $u->is_verified,
                'verified_at' => $u->verified_at?->toISOString(),
                'requested_at' => $u->verification_requested_at?->toISOString(),
                'verification_reason' => $u->verification_reason,
                'divisi' => $u->anggotaProfile?->divisi ?: '-',
                'angkatan' => $u->anggotaProfile?->formatted_angkatan ?? '-',
            ]);

        $angkatans = Angkatan::options()->values();

        $changeRequests = ProfileChangeRequest::with('user')
            ->where('status', 'pending')
            ->latest()
            ->take(20)
            ->get()
            ->map(fn (ProfileChangeRequest $req) => [
                'id' => $req->id,
                'user_id' => $req->user_id,
                'user_name' => $req->user?->name ?? '-',
                'target_type' => $req->target_type,
                'action' => $req->action,
                'target_id' => $req->target_id,
                'payload' => $req->payload,
                'reason' => $req->reason,
                'created_at' => $req->created_at?->diffForHumans(),
            ]);

        return Inertia::render('Admin/Dashboard', [
            'stats' => $stats,
            'kehadiranStatistik' => $kehadiranStatistik,
            'aktivitasTerbaru' => $aktivitasTerbaru,
            'calonAnggotaPending' => $calonAnggotaPending,
            'usersForVerification' => $usersForVerification,
            'angkatans' => $angkatans,
            'changeRequests' => $changeRequests,
        ]);
    }

    public function konfirmasiPendaftaran(Request $request, PendaftaranCalonAnggota $pendaftaran): RedirectResponse
    {
        $validated = $request->validate([
            'aksi' => ['required', 'in:terima,tolak'],
            'catatan' => ['nullable', 'string', 'max:500'],
        ]);

        $statusBaru = $validated['aksi'] === 'terima'
            ? StatusPendaftaran::Diterima
            : StatusPendaftaran::Ditolak;

        if ($validated['aksi'] === 'terima') {
            $username = $pendaftaran->username_otomatis ?: CredentialGeneratorService::generateUsername($pendaftaran->nama_lengkap);
            $password = $pendaftaran->password_otomatis ?: CredentialGeneratorService::generatePassword();
            $email = ! empty($pendaftaran->email) ? $pendaftaran->email : "{$username}@fktp.sch.id";

            $pendaftaran->username_otomatis = $username;
            $pendaftaran->password_otomatis = $password;
            $pendaftaran->email = $email;

            if (! $pendaftaran->user_id) {
                $existingUser = User::where('email', $email)->first();

                if ($existingUser) {
                    $user = $existingUser;
                    if ($user->role === Role::User) {
                        $user->role = Role::Anggota;
                    }
                    if (! $user->no_hp && $pendaftaran->no_hp) {
                        $user->no_hp = $pendaftaran->no_hp;
                    }
                    $user->save();
                } else {
                    $user = User::create([
                        'name' => $pendaftaran->nama_lengkap,
                        'username' => $username,
                        'email' => $email,
                        'password' => Hash::make($password),
                        'initial_password' => $password,
                        'role' => Role::Anggota,
                        'no_hp' => $pendaftaran->no_hp,
                    ]);
                }

                $angkatanSekolah = (int) ($pendaftaran->angkatan_sekolah ?: 51);
                $matchedAngkatan = Angkatan::where('angkatan_sekolah', $angkatanSekolah)->first();
                $angkatanFktp = $matchedAngkatan?->angkatan_fktp;
                $tahunAngkatan = $matchedAngkatan?->tahun ?? (2026 + max(0, $angkatanSekolah - 51));
                $matchedJurusan = Jurusan::query()->get()
                    ->first(fn (Jurusan $j) => $j->label === $pendaftaran->jurusan || $j->nama === $pendaftaran->jurusan || $j->kode === $pendaftaran->jurusan);
                $lamaStudi = $matchedJurusan?->lama_studi ?? 3;

                $user->anggotaProfile()->updateOrCreate(
                    ['user_id' => $user->id],
                    [
                        'kelas' => ! empty($pendaftaran->kelas) && $pendaftaran->kelas !== '-' ? $pendaftaran->kelas : '-',
                        'jurusan' => $pendaftaran->jurusan,
                        'jabatan' => 'Anggota',
                        'angkatan' => Angkatan::formatLabel($angkatanFktp, $angkatanSekolah),
                        'angkatan_fktp' => $angkatanFktp,
                        'angkatan_sekolah' => $angkatanSekolah,
                        'tahun_angkatan' => $tahunAngkatan,
                        'tahun_kelulusan' => $tahunAngkatan + $lamaStudi,
                        'status' => 'aktif',
                        'onboarding_completed' => false,
                        'minat_bakat' => $pendaftaran->alasan_gabung,
                    ]
                );

                $pendaftaran->user_id = $user->id;
            }

            $pendaftaran->status = StatusPendaftaran::Diterima;
            $pendaftaran->catatan_admin = $validated['catatan'] ?? 'Pendaftaran disetujui, akun anggota aktif.';
            $pendaftaran->dikonfirmasi_oleh = $request->user()->id;
            $pendaftaran->dikonfirmasi_pada = now();
            $pendaftaran->save();

            ActivityLogger::log(
                'Kredensial',
                'konfirmasi',
                "Menerima pendaftaran anggota baru: {$pendaftaran->nama_lengkap}",
                $request->user()
            );

            return back()->with('success', "Pendaftaran {$pendaftaran->nama_lengkap} berhasil diterima! Akun aktif: Username {$username}, Password: {$password}");
        } else {
            $pendaftaran->update([
                'status' => StatusPendaftaran::Ditolak,
                'catatan_admin' => $validated['catatan'] ?? 'Pendaftaran belum dapat diterima.',
                'dikonfirmasi_oleh' => $request->user()->id,
                'dikonfirmasi_pada' => now(),
            ]);

            ActivityLogger::log(
                'Kredensial',
                'konfirmasi',
                "Menolak pendaftaran: {$pendaftaran->nama_lengkap}",
                $request->user()
            );

            return back()->with('success', "Pendaftaran {$pendaftaran->nama_lengkap} berhasil ditolak.");
        }
    }

    public function verifyUser(Request $request, User $user): RedirectResponse
    {
        $user->is_verified = true;
        $user->verified_at = now();
        $user->verified_by = $request->user()->id;
        $user->save();

        ActivityLogger::log(
            'Verifikasi Akun',
            'konfirmasi',
            "Memverifikasi akun {$user->name} untuk akses portofolio.",
            $request->user()
        );

        return back()->with('success', "Akun {$user->name} berhasil diverifikasi.");
    }

    public function unverifyUser(Request $request, User $user): RedirectResponse
    {
        if ($user->isAdmin()) {
            return back()->with('error', 'Status verifikasi akun Admin tidak dapat dicabut.');
        }

        $user->is_verified = false;
        $user->verified_at = null;
        $user->verified_by = null;
        $user->verification_requested_at = null;
        $user->verification_reason = null;
        $user->save();

        ActivityLogger::log(
            'Verifikasi Akun',
            'edit',
            "Mencabut verifikasi akun {$user->name}.",
            $request->user()
        );

        return back()->with('success', "Verifikasi akun {$user->name} telah dicabut.");
    }

    public function approveChangeRequest(Request $request, ProfileChangeRequest $changeRequest): RedirectResponse
    {
        if ($changeRequest->status !== 'pending') {
            return back()->with('error', 'Pengajuan ini sudah diproses sebelumnya.');
        }

        $targetUser = $changeRequest->user;
        $payload = $changeRequest->payload ?? [];

        if ($changeRequest->target_type === 'profil' || $changeRequest->target_type === 'keahlian') {
            if ($targetUser) {
                if (! empty($payload['name'])) {
                    $targetUser->name = $payload['name'];
                }
                if (array_key_exists('no_hp', $payload)) {
                    $targetUser->no_hp = $payload['no_hp'];
                }
                if (! empty($payload['avatar_url'])) {
                    $targetUser->avatar_url = $payload['avatar_url'];
                }
                $targetUser->save();

                $profileUpdates = array_filter([
                    'kelas' => $payload['kelas'] ?? null,
                    'jurusan' => $payload['jurusan'] ?? null,
                    'tanggal_lahir' => $payload['tanggal_lahir'] ?? null,
                    'tahun_kelulusan' => $payload['tahun_kelulusan'] ?? null,
                    'bio' => array_key_exists('bio', $payload) ? $payload['bio'] : null,
                    'pengalaman' => array_key_exists('pengalaman', $payload) ? $payload['pengalaman'] : null,
                    'keahlian' => $payload['keahlian'] ?? null,
                ], fn ($v) => $v !== null);

                if (! empty($profileUpdates) && $targetUser->anggotaProfile) {
                    $targetUser->anggotaProfile->update($profileUpdates);
                }
            }
        } elseif ($changeRequest->target_type === 'portofolio') {
            $portofolio = Portofolio::where('id', $changeRequest->target_id)
                ->where('user_id', $changeRequest->user_id)
                ->first();

            if ($portofolio) {
                if ($changeRequest->action === 'delete') {
                    if ($portofolio->file_path && Storage::disk('local')->exists($portofolio->file_path)) {
                        Storage::disk('local')->delete($portofolio->file_path);
                    }
                    if ($portofolio->gambar_path && Storage::disk('local')->exists($portofolio->gambar_path)) {
                        Storage::disk('local')->delete($portofolio->gambar_path);
                    }
                    $portofolio->delete();
                } elseif ($changeRequest->action === 'update') {
                    $portofolio->update(array_intersect_key($payload, array_flip([
                        'judul', 'deskripsi', 'kategori', 'peran', 'teknologi', 'tahun', 'tautan_eksternal', 'tanggal_karya',
                        'file_path', 'file_name', 'mime_type', 'file_size', 'gambar_path',
                    ])));
                }
            }
        }

        $changeRequest->update([
            'status' => 'approved',
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
            'review_note' => $request->input('review_note', 'Disetujui oleh Admin.'),
        ]);

        ActivityLogger::log(
            'Profil & Portofolio',
            'konfirmasi',
            "Menyetujui pengajuan {$changeRequest->action} {$changeRequest->target_type} milik {$targetUser?->name}.",
            $request->user()
        );

        return back()->with('success', 'Pengajuan perubahan berhasil disetujui dan langsung diterapkan.');
    }

    public function rejectChangeRequest(Request $request, ProfileChangeRequest $changeRequest): RedirectResponse
    {
        if ($changeRequest->status !== 'pending') {
            return back()->with('error', 'Pengajuan ini sudah diproses sebelumnya.');
        }

        $changeRequest->update([
            'status' => 'rejected',
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
            'review_note' => $request->input('review_note', 'Ditolak oleh Admin.'),
        ]);

        return back()->with('success', 'Pengajuan perubahan telah ditolak.');
    }

    public function storeAngkatan(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'angkatan_fktp' => ['required', 'integer', 'min:1', 'max:999', 'unique:angkatans,angkatan_fktp'],
            'angkatan_sekolah' => ['required', 'integer', 'min:51', 'max:999'],
            'tahun' => ['required', 'integer', 'min:2026', 'max:2100', 'unique:angkatans,tahun'],
            'tahun_kelulusan' => ['required', 'integer', 'gte:tahun', 'max:2110'],
        ], [
            'angkatan_fktp.required' => 'Nomor angkatan FKTP wajib dipilih.',
            'angkatan_fktp.integer' => 'Nomor angkatan FKTP harus berupa angka.',
            'angkatan_fktp.unique' => 'Nomor angkatan FKTP tersebut sudah terdaftar.',
            'angkatan_sekolah.required' => 'Nomor angkatan sekolah wajib dipilih.',
            'angkatan_sekolah.integer' => 'Nomor angkatan sekolah harus berupa angka.',
            'angkatan_sekolah.min' => 'Angkatan sekolah harus dimulai dari minimal 51.',
            'tahun.required' => 'Tahun masuk angkatan wajib diisi.',
            'tahun.integer' => 'Tahun masuk angkatan harus berupa angka.',
            'tahun.min' => 'Tahun masuk angkatan minimal 2026.',
            'tahun.unique' => 'Tahun masuk angkatan tersebut sudah terdaftar.',
            'tahun_kelulusan.required' => 'Tahun kelulusan wajib diisi.',
            'tahun_kelulusan.gte' => 'Tahun kelulusan tidak boleh lebih kecil dari tahun masuk.',
        ]);

        $angkatan = Angkatan::create($validated);

        ActivityLogger::log(
            'Angkatan',
            'tambah',
            "Menambahkan {$angkatan->label} (Tahun {$angkatan->tahun} - Lulus {$angkatan->tahun_kelulusan}).",
            $request->user()
        );

        return back()->with('success', "{$angkatan->label} berhasil ditambahkan.");
    }

    public function updateAngkatan(Request $request, Angkatan $angkatan): RedirectResponse
    {
        $validated = $request->validate([
            'angkatan_fktp' => ['required', 'integer', 'min:1', 'max:999', "unique:angkatans,angkatan_fktp,{$angkatan->id}"],
            'angkatan_sekolah' => ['required', 'integer', 'min:51', 'max:999'],
            'tahun' => ['required', 'integer', 'min:2026', 'max:2100', "unique:angkatans,tahun,{$angkatan->id}"],
            'tahun_kelulusan' => ['required', 'integer', 'gte:tahun', 'max:2110'],
        ], [
            'angkatan_fktp.required' => 'Nomor angkatan FKTP wajib dipilih.',
            'angkatan_fktp.unique' => 'Nomor angkatan FKTP tersebut sudah terdaftar.',
            'angkatan_sekolah.required' => 'Nomor angkatan sekolah wajib dipilih.',
            'angkatan_sekolah.min' => 'Angkatan sekolah harus dimulai dari minimal 51.',
            'tahun.required' => 'Tahun masuk angkatan wajib diisi.',
            'tahun.min' => 'Tahun masuk angkatan minimal 2026.',
            'tahun.unique' => 'Tahun masuk angkatan tersebut sudah terdaftar.',
            'tahun_kelulusan.required' => 'Tahun kelulusan wajib diisi.',
            'tahun_kelulusan.gte' => 'Tahun kelulusan tidak boleh lebih kecil dari tahun masuk.',
        ]);

        $oldFktp = $angkatan->angkatan_fktp;
        $oldTahun = $angkatan->tahun;

        $angkatan->update($validated);

        AnggotaProfile::where('angkatan_fktp', $oldFktp)
            ->where('tahun_angkatan', $oldTahun)
            ->update([
                'angkatan_fktp' => $angkatan->angkatan_fktp,
                'angkatan_sekolah' => $angkatan->angkatan_sekolah,
                'tahun_angkatan' => $angkatan->tahun,
                'angkatan' => $angkatan->label,
            ]);

        ActivityLogger::log(
            'Angkatan',
            'edit',
            "Memperbarui angkatan menjadi {$angkatan->label} (Tahun {$angkatan->tahun}).",
            $request->user()
        );

        return back()->with('success', "{$angkatan->label} berhasil diperbarui.");
    }

    public function destroyAngkatan(Request $request, Angkatan $angkatan): RedirectResponse
    {
        if (Angkatan::count() <= 1) {
            return back()->with('error', 'Minimal harus ada satu data angkatan yang aktif.');
        }

        $inUse = AnggotaProfile::where('angkatan_fktp', $angkatan->angkatan_fktp)
            ->where('tahun_angkatan', $angkatan->tahun)
            ->exists();

        if ($inUse) {
            return back()->with('error', "{$angkatan->label} masih digunakan oleh data anggota/pengurus dan tidak dapat dihapus.");
        }

        $label = $angkatan->label;
        $angkatan->delete();

        ActivityLogger::log(
            'Angkatan',
            'hapus',
            "Menghapus data {$label}.",
            $request->user()
        );

        return back()->with('success', "{$label} berhasil dihapus.");
    }

    public function storeJurusan(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'kode' => ['required', 'string', 'max:20', 'unique:jurusans,kode'],
            'nama' => ['required', 'string', 'max:120', 'unique:jurusans,nama'],
            'lama_studi' => ['required', 'integer', 'in:3,4'],
        ], [
            'kode.required' => 'Kode jurusan wajib diisi.',
            'kode.unique' => 'Kode jurusan tersebut sudah terdaftar.',
            'nama.required' => 'Nama jurusan wajib diisi.',
            'nama.unique' => 'Nama jurusan tersebut sudah terdaftar.',
            'lama_studi.required' => 'Lama studi wajib dipilih (3 atau 4 tahun).',
            'lama_studi.in' => 'Lama studi harus 3 tahun atau 4 tahun.',
        ]);

        $jurusan = Jurusan::create([
            'kode' => strtoupper(trim(strip_tags($validated['kode']))),
            'nama' => trim(strip_tags($validated['nama'])),
            'lama_studi' => (int) $validated['lama_studi'],
        ]);

        ActivityLogger::log(
            'Jurusan',
            'tambah',
            "Menambahkan jurusan {$jurusan->label} ({$jurusan->lama_studi} Tahun).",
            $request->user()
        );

        return back()->with('success', "Jurusan {$jurusan->label} berhasil ditambahkan.");
    }

    public function updateJurusan(Request $request, Jurusan $jurusan): RedirectResponse
    {
        $validated = $request->validate([
            'kode' => ['required', 'string', 'max:20', "unique:jurusans,kode,{$jurusan->id}"],
            'nama' => ['required', 'string', 'max:120', "unique:jurusans,nama,{$jurusan->id}"],
            'lama_studi' => ['required', 'integer', 'in:3,4'],
        ], [
            'kode.required' => 'Kode jurusan wajib diisi.',
            'kode.unique' => 'Kode jurusan tersebut sudah terdaftar.',
            'nama.required' => 'Nama jurusan wajib diisi.',
            'nama.unique' => 'Nama jurusan tersebut sudah terdaftar.',
            'lama_studi.required' => 'Lama studi wajib dipilih (3 atau 4 tahun).',
            'lama_studi.in' => 'Lama studi harus 3 tahun atau 4 tahun.',
        ]);

        $oldLabel = $jurusan->label;
        $jurusan->update([
            'kode' => strtoupper(trim(strip_tags($validated['kode']))),
            'nama' => trim(strip_tags($validated['nama'])),
            'lama_studi' => (int) $validated['lama_studi'],
        ]);

        AnggotaProfile::where('jurusan', $oldLabel)->update(['jurusan' => $jurusan->label]);

        ActivityLogger::log(
            'Jurusan',
            'edit',
            "Memperbarui jurusan menjadi {$jurusan->label} ({$jurusan->lama_studi} Tahun).",
            $request->user()
        );

        return back()->with('success', "Jurusan {$jurusan->label} berhasil diperbarui.");
    }

    public function destroyJurusan(Request $request, Jurusan $jurusan): RedirectResponse
    {
        if (Jurusan::count() <= 1) {
            return back()->with('error', 'Minimal harus ada satu data jurusan yang aktif.');
        }

        $inUse = AnggotaProfile::where('jurusan', $jurusan->label)
            ->orWhere('jurusan', $jurusan->nama)
            ->orWhere('jurusan', $jurusan->kode)
            ->exists();

        if ($inUse) {
            return back()->with('error', "Jurusan {$jurusan->label} masih digunakan oleh data anggota/pengurus dan tidak dapat dihapus.");
        }

        $label = $jurusan->label;
        $jurusan->delete();

        ActivityLogger::log(
            'Jurusan',
            'hapus',
            "Menghapus jurusan {$label}.",
            $request->user()
        );

        return back()->with('success', "Jurusan {$label} berhasil dihapus.");
    }
}
