<?php

namespace App\Http\Controllers\Dashboard;

use App\Enums\Role;
use App\Enums\StatusPendaftaran;
use App\Http\Controllers\Controller;
use App\Models\AnggotaProfile;
use App\Models\PendaftaranCalonAnggota;
use App\Models\User;
use App\Services\ActivityLogger;
use App\Services\CredentialGeneratorService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class KredensialMemberController extends Controller
{
    /**
     * Memeriksa otorisasi pengurus (admin, ketua, wakil ketua, sekretaris, bendahara).
     */
    protected function checkAuthorized(Request $request): void
    {
        if (! $request->user()->isAuthorizedOfficer()) {
            abort(403, 'Akses terbatas hanya untuk pengurus berwenang (Admin, Ketua, Wakil Ketua, Sekretaris, Bendahara).');
        }
    }

    public function index(Request $request): Response
    {
        $this->checkAuthorized($request);
        $showTrash = $request->boolean('trash');
        $scope = $request->query('scope', 'semua');
        $divisi = $request->query('divisi', 'semua');
        $search = $request->query('search', '');

        $accountsList = $this->getAccountsQuery($request);

        // Raw pendaftar query for backward compatibility with modals
        $query = PendaftaranCalonAnggota::query();
        if ($showTrash) {
            $pendaftarList = $query->ownedTrash($request->user()->id)->latest('deleted_at')->get();
        } else {
            $pendaftarList = $query->latest()->get();
        }

        $trashCount = PendaftaranCalonAnggota::ownedTrash($request->user()->id)->count();

        $stats = [
            'total_akun' => User::whereIn('role', [Role::Anggota, Role::Pengurus, Role::Mentor])->count(),
            'total_anggota' => User::where('role', Role::Anggota)->count(),
            'total_pengurus' => User::where('role', Role::Pengurus)->count(),
            'total_mentor' => User::where('role', Role::Mentor)->count(),
            'total_pendaftar' => PendaftaranCalonAnggota::count(),
            'menunggu_konfirmasi' => PendaftaranCalonAnggota::where('status', StatusPendaftaran::MenungguKonfirmasi)->count(),
            'diterima' => PendaftaranCalonAnggota::where('status', StatusPendaftaran::Diterima)->count(),
            'ditolak' => PendaftaranCalonAnggota::where('status', StatusPendaftaran::Ditolak)->count(),
        ];

        return Inertia::render('Dashboard/Kredensial/Index', [
            'accountsList' => $accountsList,
            'pendaftarList' => $pendaftarList,
            'stats' => $stats,
            'filters' => [
                'scope' => $scope,
                'divisi' => $divisi,
                'search' => $search,
            ],
            'showTrash' => $showTrash,
            'trashCount' => $trashCount,
        ]);
    }

    /**
     * Konfirmasi penerimaan calon anggota atau buat akun mentor otomatis.
     */
    public function store(Request $request): RedirectResponse
    {
        $this->checkAuthorized($request);

        $validated = $request->validate([
            'tipe' => ['nullable', 'string', 'in:anggota,mentor'],
            'nama_lengkap' => ['required', 'string', 'max:255'],
            'no_hp' => ['required', 'string', 'max:20'],
            'kelas' => ['nullable', 'string', 'max:50'],
            'jurusan' => ['nullable', 'string', 'max:100'],
            'email' => ['nullable', 'email', 'max:255'],
            'alasan_gabung' => ['nullable', 'string', 'max:1000'],
        ]);

        if (($validated['tipe'] ?? 'anggota') === 'mentor') {
            $username = CredentialGeneratorService::generateUsername($validated['nama_lengkap']);
            if (User::where('username', $username)->exists()) {
                $username = $username.rand(10, 99);
            }
            $password = CredentialGeneratorService::generatePassword();
            $email = ! empty($validated['email']) ? $validated['email'] : "{$username}@mentor.fktp.sch.id";

            $mentor = User::create([
                'name' => $validated['nama_lengkap'],
                'username' => $username,
                'email' => $email,
                'password' => Hash::make($password),
                'initial_password' => $password,
                'role' => Role::Mentor,
                'no_hp' => $validated['no_hp'],
            ]);

            ActivityLogger::log(
                'Kredensial',
                'tambah',
                "Membuat akun mentor baru: {$mentor->name} ({$mentor->username})",
                $request->user()
            );

            return back()->with('success', "Akun mentor {$mentor->name} berhasil dibuat! Username: {$username}, Password: {$password}");
        }

        $email = ! empty($validated['email']) ? $validated['email'] : null;

        $pendaftar = PendaftaranCalonAnggota::create([
            'nama_lengkap' => $validated['nama_lengkap'],
            'no_hp' => $validated['no_hp'],
            'email' => $email,
            'kelas' => $validated['kelas'] ?? 'X-1',
            'jurusan' => $validated['jurusan'] ?? 'Umum',
            'alasan_gabung' => $validated['alasan_gabung'] ?? 'Pendaftaran calon anggota oleh pengurus/admin',
            'username_otomatis' => null,
            'password_otomatis' => null,
            'user_id' => null,
            'status' => StatusPendaftaran::MenungguKonfirmasi,
        ]);

        ActivityLogger::log(
            'Kredensial',
            'tambah',
            "Mendaftarkan calon anggota baru: {$pendaftar->nama_lengkap}",
            $request->user()
        );

        return back()->with('success', "Calon anggota {$pendaftar->nama_lengkap} berhasil didaftarkan!");
    }

    public function update(Request $request, PendaftaranCalonAnggota $pendaftaran): RedirectResponse
    {
        $this->checkAuthorized($request);

        $validated = $request->validate([
            'nama_lengkap' => ['required', 'string', 'max:255'],
            'no_hp' => ['required', 'string', 'max:20'],
            'kelas' => ['required', 'string', 'max:50'],
            'jurusan' => ['required', 'string', 'max:100'],
            'email' => ['nullable', 'email', 'max:255'],
            'alasan_gabung' => ['nullable', 'string', 'max:1000'],
            'password_otomatis' => ['nullable', 'string', 'min:6'],
        ]);

        $pendaftaran->nama_lengkap = $validated['nama_lengkap'];
        $pendaftaran->no_hp = $validated['no_hp'];
        $pendaftaran->kelas = $validated['kelas'];
        $pendaftaran->jurusan = $validated['jurusan'];
        if (! empty($validated['email'])) {
            $pendaftaran->email = $validated['email'];
        }
        if (isset($validated['alasan_gabung'])) {
            $pendaftaran->alasan_gabung = $validated['alasan_gabung'];
        }
        if (! empty($validated['password_otomatis'])) {
            $pendaftaran->password_otomatis = $validated['password_otomatis'];
            if ($pendaftaran->user) {
                $pendaftaran->user->update(['password' => Hash::make($validated['password_otomatis'])]);
            }
        }
        $pendaftaran->save();

        ActivityLogger::log(
            'Kredensial',
            'edit',
            "Memperbarui data pendaftar: {$pendaftaran->nama_lengkap}",
            $request->user()
        );

        return back()->with('success', "Data {$pendaftaran->nama_lengkap} berhasil diperbarui!");
    }

    public function konfirmasi(Request $request, PendaftaranCalonAnggota $pendaftaran): RedirectResponse
    {
        $this->checkAuthorized($request);

        $validated = $request->validate([
            'aksi' => ['required', 'in:terima,tolak'],
            'catatan' => ['nullable', 'string', 'max:500'],
        ]);

        if ($validated['aksi'] === 'terima') {
            $username = $pendaftaran->username_otomatis ?: CredentialGeneratorService::generateUsername($pendaftaran->nama_lengkap);
            $password = $pendaftaran->password_otomatis ?: CredentialGeneratorService::generatePassword();
            $email = ! empty($pendaftaran->email) ? $pendaftaran->email : "{$username}@fktp.sch.id";

            $pendaftaran->username_otomatis = $username;
            $pendaftaran->password_otomatis = $password;
            $pendaftaran->email = $email;

            // Buat akun User jika belum ada
            if (! $pendaftaran->user_id) {
                $user = User::create([
                    'name' => $pendaftaran->nama_lengkap,
                    'username' => $username,
                    'email' => $email,
                    'password' => Hash::make($password),
                    'initial_password' => $password,
                    'role' => Role::Anggota,
                    'no_hp' => $pendaftaran->no_hp,
                ]);

                AnggotaProfile::create([
                    'user_id' => $user->id,
                    'kelas' => $pendaftaran->kelas,
                    'jurusan' => $pendaftaran->jurusan,
                    'angkatan' => date('Y').'/'.(date('Y') + 1),
                    'status' => 'aktif',
                    'minat_bakat' => $pendaftaran->alasan_gabung,
                ]);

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
                "Menerima pendaftaran calon anggota: {$pendaftaran->nama_lengkap}",
                $request->user()
            );

            return back()->with('success', "Akun untuk {$pendaftaran->nama_lengkap} berhasil diaktifkan! Otomatis resmi menjadi Anggota Aktif. Username: {$username}, Password: {$password}");
        } else {
            $pendaftaran->update([
                'status' => StatusPendaftaran::Ditolak,
                'catatan_admin' => $validated['catatan'] ?? 'Pendaftaran ditolak oleh pengurus berwenang.',
                'dikonfirmasi_oleh' => $request->user()->id,
                'dikonfirmasi_pada' => now(),
            ]);

            ActivityLogger::log(
                'Kredensial',
                'konfirmasi',
                "Menolak pendaftaran calon anggota: {$pendaftaran->nama_lengkap}",
                $request->user()
            );

            return back()->with('success', "Pendaftaran {$pendaftaran->nama_lengkap} telah ditolak.");
        }
    }

    /**
     * Export data kredensial anggota ke file Excel/CSV.
     */
    public function destroy(Request $request, PendaftaranCalonAnggota $pendaftaran): RedirectResponse
    {
        $this->checkAuthorized($request);

        $name = $pendaftaran->nama_lengkap;
        if ($pendaftaran->user_id) {
            $pendaftaran->user?->delete();
        }
        $pendaftaran->delete();

        ActivityLogger::log(
            'Kredensial',
            'hapus_ke_tong_sampah',
            "Memindahkan data calon anggota {$name} ke tong sampah.",
            $request->user()
        );

        return back()->with('success', "Data calon anggota {$name} berhasil dipindahkan ke Tong Sampah.");
    }

    public function restore(Request $request, int $id): RedirectResponse
    {
        $this->checkAuthorized($request);

        $pendaftaran = PendaftaranCalonAnggota::ownedTrash($request->user()->id)->findOrFail($id);
        $name = $pendaftaran->nama_lengkap;
        if ($pendaftaran->user_id) {
            $user = User::onlyTrashed()->find($pendaftaran->user_id);
            $user?->restore();
        }
        $pendaftaran->restore();

        ActivityLogger::log(
            'Kredensial',
            'pulihkan',
            "Memulihkan data calon anggota {$name} dari tong sampah.",
            $request->user()
        );

        return back()->with('success', "Data calon anggota {$name} berhasil dipulihkan!");
    }

    public function forceDelete(Request $request, int $id): RedirectResponse
    {
        $this->checkAuthorized($request);

        $pendaftaran = PendaftaranCalonAnggota::ownedTrash($request->user()->id)->findOrFail($id);
        $name = $pendaftaran->nama_lengkap;
        if ($pendaftaran->user_id) {
            $user = User::withTrashed()->find($pendaftaran->user_id);
            $user?->anggotaProfile()?->forceDelete();
            $user?->forceDelete();
        }
        $pendaftaran->forceDelete();

        ActivityLogger::log(
            'Kredensial',
            'hapus_permanen',
            "Menghapus permanen data calon anggota {$name}.",
            $request->user()
        );

        return back()->with('success', "Data calon anggota {$name} berhasil dihapus permanen.");
    }

    /**
     * Hapus akun pengguna (User) langsung dari menu Akun Anggota/Kredensial.
     */
    public function destroyUser(Request $request, User $user): RedirectResponse
    {
        $this->checkAuthorized($request);

        $name = $user->name;
        PendaftaranCalonAnggota::where('user_id', $user->id)->delete();
        $user->delete();

        ActivityLogger::log(
            'Kredensial',
            'hapus_ke_tong_sampah',
            "Memindahkan akun {$name} (@{$user->username}) ke tong sampah.",
            $request->user()
        );

        return back()->with('success', "Akun {$name} berhasil dipindahkan ke Tong Sampah.");
    }

    /**
     * Mengambil daftar akun gabungan (Anggota, Pengurus, Pendaftaran) sesuai filter scope dan divisi.
     */
    protected function getAccountsQuery(Request $request): array
    {
        $showTrash = $request->boolean('trash');
        $scope = $request->query('scope', 'semua');
        $divisi = $request->query('divisi', 'semua');
        $search = $request->query('search');

        $items = collect();

        if ($showTrash) {
            $trashedPendaftaran = PendaftaranCalonAnggota::onlyTrashed()->with('user');
            if ($search) {
                $trashedPendaftaran->where(function ($q) use ($search) {
                    $q->where('nama_lengkap', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhere('no_hp', 'like', "%{$search}%");
                });
            }
            foreach ($trashedPendaftaran->latest('deleted_at')->get() as $p) {
                $items->push([
                    'id' => $p->id,
                    'user_id' => $p->user_id,
                    'tipe' => 'pendaftaran',
                    'tipe_label' => 'Tong Sampah',
                    'nama_lengkap' => $p->nama_lengkap,
                    'username' => $p->username_otomatis ?? '-',
                    'initial_password' => $p->password_otomatis ?? '-',
                    'email' => $p->email ?? '-',
                    'no_hp' => $p->no_hp,
                    'divisi' => '-',
                    'jabatan' => 'Calon Anggota',
                    'kelas' => $p->kelas,
                    'jurusan' => $p->jurusan ?? '-',
                    'status' => 'Di Tong Sampah',
                    'created_at' => $p->deleted_at?->translatedFormat('d M Y, H:i') ?? '-',
                    'raw_date' => $p->deleted_at,
                    'pendaftaran_item' => $p,
                ]);
            }

            return $items->sortByDesc('raw_date')->values()->all();
        }

        // 1. Akun Anggota
        if (in_array($scope, ['semua', 'anggota'])) {
            $anggotaQuery = User::with('anggotaProfile')->where('role', Role::Anggota);
            if ($search) {
                $anggotaQuery->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('username', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhere('no_hp', 'like', "%{$search}%");
                });
            }
            foreach ($anggotaQuery->latest()->get() as $user) {
                $items->push([
                    'id' => $user->id,
                    'user_id' => $user->id,
                    'tipe' => 'anggota',
                    'tipe_label' => 'Anggota',
                    'nama_lengkap' => $user->name,
                    'username' => $user->username ?? '-',
                    'initial_password' => $user->initial_password ?? 'fktp'.date('Y'),
                    'email' => $user->email,
                    'no_hp' => $user->no_hp ?? '-',
                    'divisi' => $user->anggotaProfile?->divisi ?? 'Media',
                    'jabatan' => $user->anggotaProfile?->jabatan ?? 'Anggota',
                    'kelas' => $user->anggotaProfile?->kelas ?? '-',
                    'jurusan' => $user->anggotaProfile?->jurusan ?? '-',
                    'status' => 'Aktif',
                    'created_at' => $user->created_at?->translatedFormat('d M Y, H:i') ?? '-',
                    'raw_date' => $user->created_at,
                    'pendaftaran_item' => null,
                ]);
            }
        }

        // 2. Akun Pengurus
        if (in_array($scope, ['semua', 'pengurus'])) {
            $pengurusQuery = User::with('anggotaProfile')->where('role', Role::Pengurus);
            if ($divisi && $divisi !== 'semua') {
                $pengurusQuery->whereHas('anggotaProfile', fn ($q) => $q->where('divisi', $divisi));
            }
            if ($search) {
                $pengurusQuery->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('username', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhere('no_hp', 'like', "%{$search}%");
                });
            }
            foreach ($pengurusQuery->latest()->get() as $user) {
                $items->push([
                    'id' => $user->id,
                    'user_id' => $user->id,
                    'tipe' => 'pengurus',
                    'tipe_label' => 'Pengurus ('.($user->anggotaProfile?->divisi ?? 'Inti').')',
                    'nama_lengkap' => $user->name,
                    'username' => $user->username ?? '-',
                    'initial_password' => $user->initial_password ?? 'fktp'.date('Y'),
                    'email' => $user->email,
                    'no_hp' => $user->no_hp ?? '-',
                    'divisi' => $user->anggotaProfile?->divisi ?? 'Inti',
                    'jabatan' => $user->anggotaProfile?->jabatan ?? 'Pengurus',
                    'kelas' => $user->anggotaProfile?->kelas ?? '-',
                    'jurusan' => $user->anggotaProfile?->jurusan ?? '-',
                    'status' => 'Aktif (Pengurus)',
                    'created_at' => $user->created_at?->translatedFormat('d M Y, H:i') ?? '-',
                    'raw_date' => $user->created_at,
                    'pendaftaran_item' => null,
                ]);
            }
        }

        // 3. Akun Mentor / Pembina
        if (in_array($scope, ['semua', 'mentor'])) {
            $mentorQuery = User::where('role', Role::Mentor);
            if ($search) {
                $mentorQuery->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('username', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhere('no_hp', 'like', "%{$search}%");
                });
            }
            foreach ($mentorQuery->latest()->get() as $user) {
                $items->push([
                    'id' => $user->id,
                    'user_id' => $user->id,
                    'tipe' => 'mentor',
                    'tipe_label' => 'Mentor',
                    'nama_lengkap' => $user->name,
                    'username' => $user->username ?? '-',
                    'initial_password' => $user->initial_password ?? 'Sudah Diubah',
                    'email' => $user->email,
                    'no_hp' => $user->no_hp ?? '-',
                    'divisi' => 'Pembina / Mentor',
                    'jabatan' => 'Mentor Ahli',
                    'kelas' => '-',
                    'jurusan' => 'Industri / Profesional',
                    'status' => 'Aktif (Mentor)',
                    'created_at' => $user->created_at?->translatedFormat('d M Y, H:i') ?? '-',
                    'raw_date' => $user->created_at,
                    'pendaftaran_item' => null,
                ]);
            }
        }

        // 4. Pendaftaran Calon Anggota
        if (in_array($scope, ['semua', 'pendaftaran'])) {
            $pendaftaranQuery = PendaftaranCalonAnggota::with('user');
            if ($search) {
                $pendaftaranQuery->where(function ($q) use ($search) {
                    $q->where('nama_lengkap', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhere('no_hp', 'like', "%{$search}%");
                });
            }
            foreach ($pendaftaranQuery->latest()->get() as $p) {
                $statusVal = $p->status instanceof StatusPendaftaran ? $p->status->value : (string) $p->status;
                $isDiterima = $statusVal === 'diterima';
                $statusText = match ($statusVal) {
                    'diterima' => 'Diterima',
                    'ditolak' => 'Ditolak',
                    default => 'Menunggu Konfirmasi',
                };
                $items->push([
                    'id' => $p->id,
                    'user_id' => $p->user_id,
                    'tipe' => 'pendaftaran',
                    'tipe_label' => 'Calon Anggota',
                    'nama_lengkap' => $p->nama_lengkap,
                    'username' => $isDiterima ? ($p->username_otomatis ?? '-') : 'Belum Ada Akun',
                    'initial_password' => $isDiterima ? ($p->password_otomatis ?? '-') : 'Menunggu Persetujuan',
                    'email' => $p->email ?? '-',
                    'no_hp' => $p->no_hp,
                    'divisi' => '-',
                    'jabatan' => 'Calon Anggota',
                    'kelas' => $p->kelas,
                    'jurusan' => $p->jurusan ?? '-',
                    'status' => $statusText,
                    'created_at' => $p->created_at?->translatedFormat('d M Y, H:i') ?? '-',
                    'raw_date' => $p->created_at,
                    'pendaftaran_item' => $p,
                ]);
            }
        }

        return $items->sortByDesc('raw_date')->values()->all();
    }

    public function exportExcel(Request $request): StreamedResponse
    {
        $this->checkAuthorized($request);

        $accountsList = $this->getAccountsQuery($request);
        $scope = $request->query('scope', 'semua');
        $divisi = $request->query('divisi', 'semua');

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="Akun-Anggota-FKTP-'.$scope.'-'.date('Ymd-His').'.csv"',
            'Pragma' => 'no-cache',
            'Cache-Control' => 'must-revalidate, post-check=0, pre-check=0',
            'Expires' => '0',
        ];

        return response()->stream(function () use ($accountsList) {
            $output = fopen('php://output', 'w');

            // UTF-8 BOM agar Excel menampilkan karakter dengan tepat
            fprintf($output, chr(0xEF).chr(0xBB).chr(0xBF));

            // Header kolom
            fputcsv($output, [
                'No',
                'Tipe Akun',
                'Nama Lengkap',
                'Divisi',
                'Jabatan',
                'Kelas',
                'Jurusan',
                'No WhatsApp / HP',
                'Email',
                'Username Otomatis',
                'Password Awal',
                'Status',
                'Tanggal Registrasi',
            ], ';');

            foreach ($accountsList as $index => $item) {
                fputcsv($output, [
                    $index + 1,
                    $item['tipe_label'] ?? ucfirst($item['tipe']),
                    $item['nama_lengkap'],
                    $item['divisi'] ?? '-',
                    $item['jabatan'] ?? '-',
                    $item['kelas'] ?? '-',
                    $item['jurusan'] ?? '-',
                    "'".$item['no_hp'],
                    $item['email'] ?? '-',
                    $item['username'] ?? '-',
                    $item['initial_password'] ?? '-',
                    $item['status'] ?? '-',
                    $item['created_at'] ?? '-',
                ], ';');
            }

            fclose($output);
        }, 200, $headers);
    }

    /**
     * Download dokumen PDF kredensial anggota & pengurus.
     */
    public function exportPdf(Request $request)
    {
        $this->checkAuthorized($request);

        $accountsList = $this->getAccountsQuery($request);
        $scope = $request->query('scope', 'semua');
        $divisi = $request->query('divisi', 'semua');

        $data = [
            'accountsList' => $accountsList,
            'scope' => $scope,
            'divisi' => $divisi,
            'generatedAt' => now()->translatedFormat('d F Y, H:i').' WIB',
            'officerName' => $request->user()->name,
            'officerJabatan' => $request->user()->anggotaProfile?->jabatan ?? 'Pengurus FKTP',
        ];

        $pdf = Pdf::loadView('pdf.kredensial', $data);
        $pdf->setPaper('A4', 'portrait');

        return $pdf->download('Kredensial-Akun-FKTP-'.$scope.'-'.date('Ymd-His').'.pdf');
    }
}
