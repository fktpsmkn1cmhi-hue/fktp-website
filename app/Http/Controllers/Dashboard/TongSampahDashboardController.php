<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\Berita;
use App\Models\DokumentasiKegiatan;
use App\Models\Kegiatan;
use App\Models\LaporanKegiatan;
use App\Models\LiburKas;
use App\Models\MateriKegiatan;
use App\Models\NotulensiRapat;
use App\Models\PemasukanKas;
use App\Models\PendaftaranCalonAnggota;
use App\Models\PengeluaranKas;
use App\Models\TemplateLaporan;
use App\Models\User;
use App\Services\ActivityLogger;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class TongSampahDashboardController extends Controller
{
    /**
     * Hapus permanen otomatis item yang sudah lebih dari 30 hari di sampah,
     * HANYA untuk item milik akun yang sedang login.
     */
    private function purgeExpiredForUser(int $userId): void
    {
        $cutoff = Carbon::now()->subDays(30);

        $models = [
            LaporanKegiatan::class,
            TemplateLaporan::class,
            MateriKegiatan::class,
            DokumentasiKegiatan::class,
            Berita::class,
            PendaftaranCalonAnggota::class,
            Kegiatan::class,
            NotulensiRapat::class,
            PemasukanKas::class,
            PengeluaranKas::class,
            LiburKas::class,
            User::class,
        ];

        foreach ($models as $modelClass) {
            $modelClass::ownedTrash($userId)
                ->where('deleted_at', '<=', $cutoff)
                ->get()
                ->each(fn ($item) => $item->forceDelete());
        }
    }

    /**
     * Tampilkan halaman Baru Dihapus pribadi per akun (tidak menampilkan sampah akun lain, termasuk bagi Admin).
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $userId = (int) $user->id;
        $activeTab = $request->query('tab', 'semua');

        // Hapus permanen otomatis item > 30 hari khusus milik akun ini
        $this->purgeExpiredForUser($userId);

        $trashLaporan = LaporanKegiatan::ownedTrash($userId)->with(['kegiatan', 'mentor'])->latest('deleted_at')->get()->map(fn ($item) => [
            'id' => $item->id,
            'modul' => 'laporan',
            'modul_label' => 'Laporan Kegiatan',
            'judul' => $item->nama_kegiatan ?: ($item->kegiatan?->nama_kegiatan ?? 'Laporan Kegiatan #'.$item->id),
            'deskripsi' => $item->ringkasan_pelaksanaan,
            'dihapus_pada' => $item->deleted_at?->translatedFormat('d M Y, H:i'),
            'deleted_ts' => $item->deleted_at?->timestamp ?? 0,
            'sisa_hari' => max(0, 30 - (int) $item->deleted_at?->diffInDays(now())),
        ]);

        $trashMateri = MateriKegiatan::ownedTrash($userId)->latest('deleted_at')->get()->map(fn ($item) => [
            'id' => $item->id,
            'modul' => 'materi',
            'modul_label' => 'Materi & Draft',
            'judul' => $item->judul,
            'deskripsi' => $item->deskripsi,
            'dihapus_pada' => $item->deleted_at?->translatedFormat('d M Y, H:i'),
            'deleted_ts' => $item->deleted_at?->timestamp ?? 0,
            'sisa_hari' => max(0, 30 - (int) $item->deleted_at?->diffInDays(now())),
        ]);

        $trashDokumentasi = DokumentasiKegiatan::ownedTrash($userId)->latest('deleted_at')->get()->map(fn ($item) => [
            'id' => $item->id,
            'modul' => 'dokumentasi',
            'modul_label' => 'Dokumentasi',
            'judul' => $item->judul,
            'deskripsi' => $item->caption,
            'dihapus_pada' => $item->deleted_at?->translatedFormat('d M Y, H:i'),
            'deleted_ts' => $item->deleted_at?->timestamp ?? 0,
            'sisa_hari' => max(0, 30 - (int) $item->deleted_at?->diffInDays(now())),
        ]);

        $trashBerita = Berita::ownedTrash($userId)->latest('deleted_at')->get()->map(fn ($item) => [
            'id' => $item->id,
            'modul' => 'berita',
            'modul_label' => 'Berita & Artikel',
            'judul' => $item->judul,
            'deskripsi' => $item->ringkasan,
            'dihapus_pada' => $item->deleted_at?->translatedFormat('d M Y, H:i'),
            'deleted_ts' => $item->deleted_at?->timestamp ?? 0,
            'sisa_hari' => max(0, 30 - (int) $item->deleted_at?->diffInDays(now())),
        ]);

        $trashAnggota = User::ownedTrash($userId)->where('role', 'anggota')->with('anggotaProfile')->latest('deleted_at')->get()->map(fn ($item) => [
            'id' => $item->id,
            'modul' => 'anggota',
            'modul_label' => 'Daftar Anggota',
            'judul' => $item->name.' (@'.$item->username.')',
            'deskripsi' => 'Kelas: '.($item->anggotaProfile?->formatted_kelas ?? '-').' | Jurusan: '.($item->anggotaProfile?->jurusan ?? '-'),
            'dihapus_pada' => $item->deleted_at?->translatedFormat('d M Y, H:i'),
            'deleted_ts' => $item->deleted_at?->timestamp ?? 0,
            'sisa_hari' => max(0, 30 - (int) $item->deleted_at?->diffInDays(now())),
        ]);

        $trashPengurus = User::ownedTrash($userId)->where('role', 'pengurus')->with('anggotaProfile')->latest('deleted_at')->get()->map(fn ($item) => [
            'id' => $item->id,
            'modul' => 'pengurus',
            'modul_label' => 'Pengurus',
            'judul' => $item->name.' (@'.$item->username.')',
            'deskripsi' => 'Divisi: '.($item->anggotaProfile?->divisi ?? '-').' | Jabatan: '.($item->anggotaProfile?->jabatan ?? '-'),
            'dihapus_pada' => $item->deleted_at?->translatedFormat('d M Y, H:i'),
            'deleted_ts' => $item->deleted_at?->timestamp ?? 0,
            'sisa_hari' => max(0, 30 - (int) $item->deleted_at?->diffInDays(now())),
        ]);

        $trashMentor = User::ownedTrash($userId)->where('role', 'mentor')->latest('deleted_at')->get()->map(fn ($item) => [
            'id' => $item->id,
            'modul' => 'mentor',
            'modul_label' => 'Mentor',
            'judul' => $item->name.' (@'.$item->username.')',
            'deskripsi' => 'Email: '.$item->email.' | No HP: '.($item->no_hp ?? '-'),
            'dihapus_pada' => $item->deleted_at?->translatedFormat('d M Y, H:i'),
            'deleted_ts' => $item->deleted_at?->timestamp ?? 0,
            'sisa_hari' => max(0, 30 - (int) $item->deleted_at?->diffInDays(now())),
        ]);

        $trashKredensial = PendaftaranCalonAnggota::ownedTrash($userId)->latest('deleted_at')->get()->map(fn ($item) => [
            'id' => $item->id,
            'modul' => 'kredensial',
            'modul_label' => 'Kredensial Member',
            'judul' => $item->nama_lengkap,
            'deskripsi' => 'No HP: '.$item->no_hp.' | Jurusan: '.($item->jurusan ?? '-'),
            'dihapus_pada' => $item->deleted_at?->translatedFormat('d M Y, H:i'),
            'deleted_ts' => $item->deleted_at?->timestamp ?? 0,
            'sisa_hari' => max(0, 30 - (int) $item->deleted_at?->diffInDays(now())),
        ]);

        $trashKumpulRutin = Kegiatan::ownedTrash($userId)->latest('deleted_at')->get()->map(fn ($item) => [
            'id' => $item->id,
            'modul' => 'kumpul-rutin',
            'modul_label' => 'Kumpul Rutin',
            'judul' => $item->nama_kegiatan,
            'deskripsi' => 'Lokasi: '.$item->lokasi.' | Tanggal: '.$item->tanggal_mulai,
            'dihapus_pada' => $item->deleted_at?->translatedFormat('d M Y, H:i'),
            'deleted_ts' => $item->deleted_at?->timestamp ?? 0,
            'sisa_hari' => max(0, 30 - (int) $item->deleted_at?->diffInDays(now())),
        ]);

        $trashNotulensi = NotulensiRapat::ownedTrash($userId)->latest('deleted_at')->get()->map(fn ($item) => [
            'id' => $item->id,
            'modul' => 'notulensi',
            'modul_label' => 'Notulensi Rapat',
            'judul' => $item->judul,
            'deskripsi' => 'Rapat: '.$item->tipe_rapat.' | Tempat: '.$item->tempat,
            'dihapus_pada' => $item->deleted_at?->translatedFormat('d M Y, H:i'),
            'deleted_ts' => $item->deleted_at?->timestamp ?? 0,
            'sisa_hari' => max(0, 30 - (int) $item->deleted_at?->diffInDays(now())),
        ]);

        $trashPemasukan = PemasukanKas::ownedTrash($userId)->latest('deleted_at')->get()->map(fn ($item) => [
            'id' => $item->id,
            'modul' => 'pemasukan',
            'modul_label' => 'Pemasukan Kas',
            'judul' => $item->sumber.' — Rp '.number_format($item->nominal, 0, ',', '.'),
            'deskripsi' => 'Tanggal: '.$item->tanggal?->format('d/m/Y').($item->catatan ? ' | '.$item->catatan : ''),
            'dihapus_pada' => $item->deleted_at?->translatedFormat('d M Y, H:i'),
            'deleted_ts' => $item->deleted_at?->timestamp ?? 0,
            'sisa_hari' => max(0, 30 - (int) $item->deleted_at?->diffInDays(now())),
        ]);

        $trashPengeluaran = PengeluaranKas::ownedTrash($userId)->latest('deleted_at')->get()->map(fn ($item) => [
            'id' => $item->id,
            'modul' => 'pengeluaran',
            'modul_label' => 'Pengeluaran Kas',
            'judul' => $item->kategori.' — Rp '.number_format($item->nominal, 0, ',', '.'),
            'deskripsi' => 'Tanggal: '.$item->tanggal?->format('d/m/Y').($item->catatan ? ' | '.$item->catatan : ''),
            'dihapus_pada' => $item->deleted_at?->translatedFormat('d M Y, H:i'),
            'deleted_ts' => $item->deleted_at?->timestamp ?? 0,
            'sisa_hari' => max(0, 30 - (int) $item->deleted_at?->diffInDays(now())),
        ]);

        $trashLibur = LiburKas::ownedTrash($userId)->latest('deleted_at')->get()->map(fn ($item) => [
            'id' => $item->id,
            'modul' => 'libur-kas',
            'modul_label' => 'Libur Kas',
            'judul' => 'Libur Kas: '.$item->tanggal?->translatedFormat('d M Y'),
            'deskripsi' => 'Alasan: '.$item->alasan,
            'dihapus_pada' => $item->deleted_at?->translatedFormat('d M Y, H:i'),
            'deleted_ts' => $item->deleted_at?->timestamp ?? 0,
            'sisa_hari' => max(0, 30 - (int) $item->deleted_at?->diffInDays(now())),
        ]);

        $allTrash = collect()
            ->concat($trashLaporan)
            ->concat($trashMateri)
            ->concat($trashDokumentasi)
            ->concat($trashBerita)
            ->concat($trashAnggota)
            ->concat($trashPengurus)
            ->concat($trashKredensial)
            ->concat($trashMentor)
            ->concat($trashKumpulRutin)
            ->concat($trashNotulensi)
            ->concat($trashPemasukan)
            ->concat($trashPengeluaran)
            ->concat($trashLibur)
            ->sortByDesc('deleted_ts')
            ->values();

        $stats = [
            'total' => $allTrash->count(),
            'laporan' => $trashLaporan->count(),
            'materi' => $trashMateri->count(),
            'dokumentasi' => $trashDokumentasi->count(),
            'berita' => $trashBerita->count(),
            'anggota' => $trashAnggota->count(),
            'pengurus' => $trashPengurus->count(),
            'kredensial' => $trashKredensial->count(),
            'mentor' => $trashMentor->count(),
            'kumpul_rutin' => $trashKumpulRutin->count(),
            'notulensi' => $trashNotulensi->count(),
            'pemasukan' => $trashPemasukan->count(),
            'pengeluaran' => $trashPengeluaran->count(),
            'libur_kas' => $trashLibur->count(),
        ];

        return Inertia::render('Dashboard/TongSampah/Index', [
            'items' => $allTrash,
            'stats' => $stats,
            'activeTab' => $activeTab,
            'canManage' => true,
        ]);
    }

    /**
     * Pulihkan data dari Baru Dihapus (WAJIB milik akun yang menghapusnya; akses milik akun lain ditolak 404).
     */
    public function restore(Request $request, string $modul, int $id): RedirectResponse
    {
        $userId = (int) $request->user()->id;
        $model = $this->getOwnedModel($modul, $id, $userId);

        if (! $model) {
            abort(404, 'Item tidak ditemukan di Baru Dihapus Anda.');
        }

        $title = $this->getItemTitle($model);

        DB::transaction(function () use ($modul, $model, $userId): void {
            // Cek agar tidak duplikat tanggal pada LiburKas saat memulihkan
            if ($model instanceof LiburKas) {
                $existsActive = LiburKas::whereDate('tanggal', $model->tanggal->toDateString())->exists();
                if ($existsActive) {
                    abort(422, 'Tanggal libur tersebut sudah aktif kembali sehingga tidak dapat dipulihkan ganda.');
                }
            }

            $model->restore();

            // Pulihkan relasi terkait tanpa data ganda
            if ($model instanceof User && in_array(strtolower($modul), ['anggota', 'pengurus'], true)) {
                PendaftaranCalonAnggota::ownedTrash($userId)
                    ->where('user_id', $model->id)
                    ->get()
                    ->each(fn ($p) => $p->restore());
            } elseif ($model instanceof PendaftaranCalonAnggota && $model->user_id) {
                $trashedUser = User::ownedTrash($userId)->find($model->user_id);
                $trashedUser?->restore();
            }
        });

        ActivityLogger::log(
            ucfirst($modul),
            'pulihkan',
            "Memulihkan item dari Baru Dihapus: {$title}",
            $request->user()
        );

        return back()->with('success', "Item \"{$title}\" berhasil dipulihkan!");
    }

    /**
     * Hapus permanen data di Baru Dihapus (WAJIB milik akun yang menghapusnya; akses milik akun lain ditolak 404).
     */
    public function forceDelete(Request $request, string $modul, int $id): RedirectResponse
    {
        $userId = (int) $request->user()->id;
        $model = $this->getOwnedModel($modul, $id, $userId);

        if (! $model) {
            abort(404, 'Item tidak ditemukan di Baru Dihapus Anda.');
        }

        $title = $this->getItemTitle($model);
        $model->forceDelete();

        ActivityLogger::log(
            ucfirst($modul),
            'hapus_permanen',
            "Menghapus permanen item: {$title}",
            $request->user()
        );

        return back()->with('success', "Item \"{$title}\" telah dihapus secara permanen.");
    }

    /**
     * Kosongkan HANYA isi Baru Dihapus milik akun yang sedang login (tidak menyentuh sampah akun lain).
     */
    public function emptyTrash(Request $request): RedirectResponse
    {
        $userId = (int) $request->user()->id;

        $models = [
            LaporanKegiatan::class,
            TemplateLaporan::class,
            MateriKegiatan::class,
            DokumentasiKegiatan::class,
            Berita::class,
            PendaftaranCalonAnggota::class,
            Kegiatan::class,
            NotulensiRapat::class,
            PemasukanKas::class,
            PengeluaranKas::class,
            LiburKas::class,
        ];

        foreach ($models as $modelClass) {
            $modelClass::ownedTrash($userId)->get()->each(fn ($m) => $m->forceDelete());
        }

        User::ownedTrash($userId)
            ->whereIn('role', ['anggota', 'mentor', 'pengurus'])
            ->get()
            ->each(fn ($u) => $u->forceDelete());

        ActivityLogger::log(
            'Baru Dihapus',
            'hapus_permanen',
            'Mengosongkan seluruh isi Baru Dihapus milik akun pribadi.',
            $request->user()
        );

        return back()->with('success', 'Seluruh isi Baru Dihapus Anda telah dibersihkan secara permanen.');
    }

    /**
     * Resolusi model HANYA dari sampah milik $userId (mencegah akses/kebocoran lintas akun).
     */
    private function getOwnedModel(string $modul, int $id, int $userId): mixed
    {
        return match (strtolower($modul)) {
            'laporan' => LaporanKegiatan::ownedTrash($userId)->find($id),
            'materi' => MateriKegiatan::ownedTrash($userId)->find($id),
            'dokumentasi' => DokumentasiKegiatan::ownedTrash($userId)->find($id),
            'berita' => Berita::ownedTrash($userId)->find($id),
            'anggota', 'mentor', 'pengurus' => User::ownedTrash($userId)->find($id),
            'kredensial' => PendaftaranCalonAnggota::ownedTrash($userId)->find($id),
            'kumpul-rutin', 'kegiatan' => Kegiatan::ownedTrash($userId)->find($id),
            'notulensi' => NotulensiRapat::ownedTrash($userId)->find($id),
            'pemasukan' => PemasukanKas::ownedTrash($userId)->find($id),
            'pengeluaran' => PengeluaranKas::ownedTrash($userId)->find($id),
            'libur-kas' => LiburKas::ownedTrash($userId)->find($id),
            default => null,
        };
    }

    private function getItemTitle(mixed $model): string
    {
        if ($model instanceof PemasukanKas) {
            return $model->sumber.' (Rp '.number_format($model->nominal, 0, ',', '.').')';
        }
        if ($model instanceof PengeluaranKas) {
            return $model->kategori.' (Rp '.number_format($model->nominal, 0, ',', '.').')';
        }
        if ($model instanceof LiburKas) {
            return 'Libur Kas '.$model->tanggal?->format('d/m/Y');
        }
        if (isset($model->judul)) {
            return $model->judul;
        }
        if (isset($model->nama_kegiatan)) {
            return $model->nama_kegiatan;
        }
        if (isset($model->name)) {
            return $model->name;
        }
        if (isset($model->nama_lengkap)) {
            return $model->nama_lengkap;
        }

        return 'Item #'.$model->id;
    }
}
