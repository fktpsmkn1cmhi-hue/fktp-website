<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\Berita;
use App\Models\DokumentasiKegiatan;
use App\Models\Kegiatan;
use App\Models\LaporanKegiatan;
use App\Models\MateriKegiatan;
use App\Models\NotulensiRapat;
use App\Models\PendaftaranCalonAnggota;
use App\Models\User;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TongSampahDashboardController extends Controller
{
    /**
     * Tampilkan halaman terpusat Tong Sampah Sistem.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $userRole = is_string($user->role) ? $user->role : $user->role->value;
        $activeTab = $request->query('tab', 'semua');

        // Ambil data sampah per modul
        $trashLaporan = LaporanKegiatan::onlyTrashed()->with(['kegiatan', 'mentor'])->latest('deleted_at')->get()->map(fn ($item) => [
            'id' => $item->id,
            'modul' => 'laporan',
            'modul_label' => 'Laporan Kegiatan',
            'judul' => $item->kegiatan?->nama_kegiatan ?? 'Laporan Kegiatan #'.$item->id,
            'deskripsi' => $item->ringkasan_pelaksanaan,
            'dihapus_pada' => $item->deleted_at?->translatedFormat('d M Y, H:i'),
        ]);

        $trashMateri = MateriKegiatan::onlyTrashed()->with('uploader')->latest('deleted_at')->get()->map(fn ($item) => [
            'id' => $item->id,
            'modul' => 'materi',
            'modul_label' => 'Materi & Draft',
            'judul' => $item->judul,
            'deskripsi' => $item->deskripsi,
            'dihapus_pada' => $item->deleted_at?->translatedFormat('d M Y, H:i'),
        ]);

        $trashDokumentasi = DokumentasiKegiatan::onlyTrashed()->with('uploader')->latest('deleted_at')->get()->map(fn ($item) => [
            'id' => $item->id,
            'modul' => 'dokumentasi',
            'modul_label' => 'Dokumentasi',
            'judul' => $item->judul,
            'deskripsi' => $item->caption,
            'dihapus_pada' => $item->deleted_at?->translatedFormat('d M Y, H:i'),
        ]);

        $trashBerita = Berita::onlyTrashed()->with('kategori')->latest('deleted_at')->get()->map(fn ($item) => [
            'id' => $item->id,
            'modul' => 'berita',
            'modul_label' => 'Berita & Artikel',
            'judul' => $item->judul,
            'deskripsi' => $item->ringkasan,
            'dihapus_pada' => $item->deleted_at?->translatedFormat('d M Y, H:i'),
        ]);

        $trashAnggota = User::onlyTrashed()->where('role', 'anggota')->with('anggotaProfile')->latest('deleted_at')->get()->map(fn ($item) => [
            'id' => $item->id,
            'modul' => 'anggota',
            'modul_label' => 'Daftar Anggota',
            'judul' => $item->name.' (@'.$item->username.')',
            'deskripsi' => 'Kelas: '.($item->anggotaProfile?->kelas ?? '-').' | Jurusan: '.($item->anggotaProfile?->jurusan ?? '-'),
            'dihapus_pada' => $item->deleted_at?->translatedFormat('d M Y, H:i'),
        ]);

        $trashKredensial = PendaftaranCalonAnggota::onlyTrashed()->latest('deleted_at')->get()->map(fn ($item) => [
            'id' => $item->id,
            'modul' => 'kredensial',
            'modul_label' => 'Kredensial Member',
            'judul' => $item->nama_lengkap,
            'deskripsi' => 'No HP: '.$item->no_hp.' | Kelas: '.$item->kelas,
            'dihapus_pada' => $item->deleted_at?->translatedFormat('d M Y, H:i'),
        ]);

        $trashMentor = User::onlyTrashed()->where('role', 'mentor')->latest('deleted_at')->get()->map(fn ($item) => [
            'id' => $item->id,
            'modul' => 'mentor',
            'modul_label' => 'Kelola Mentor',
            'judul' => $item->name.' (@'.$item->username.')',
            'deskripsi' => 'Email: '.$item->email.' | No HP: '.($item->no_hp ?? '-'),
            'dihapus_pada' => $item->deleted_at?->translatedFormat('d M Y, H:i'),
        ]);

        $trashPengurus = User::onlyTrashed()->where('role', 'pengurus')->with('anggotaProfile')->latest('deleted_at')->get()->map(fn ($item) => [
            'id' => $item->id,
            'modul' => 'pengurus',
            'modul_label' => 'Kelola Pengurus',
            'judul' => $item->name.' (@'.$item->username.')',
            'deskripsi' => 'Divisi: '.($item->anggotaProfile?->divisi ?? '-').' | Jabatan: '.($item->anggotaProfile?->jabatan ?? '-'),
            'dihapus_pada' => $item->deleted_at?->translatedFormat('d M Y, H:i'),
        ]);

        $trashKumpulRutin = Kegiatan::onlyTrashed()->with('kategori')->latest('deleted_at')->get()->map(fn ($item) => [
            'id' => $item->id,
            'modul' => 'kumpul-rutin',
            'modul_label' => 'Kumpul Rutin',
            'judul' => $item->nama_kegiatan,
            'deskripsi' => 'Lokasi: '.$item->lokasi.' | Tanggal: '.$item->tanggal_mulai,
            'dihapus_pada' => $item->deleted_at?->translatedFormat('d M Y, H:i'),
        ]);

        $trashNotulensi = NotulensiRapat::onlyTrashed()->latest('deleted_at')->get()->map(fn ($item) => [
            'id' => $item->id,
            'modul' => 'notulensi',
            'modul_label' => 'Notulensi Rapat',
            'judul' => $item->judul,
            'deskripsi' => 'Rapat: '.$item->tipe_rapat.' | Tempat: '.$item->tempat,
            'dihapus_pada' => $item->deleted_at?->translatedFormat('d M Y, H:i'),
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
            ->sortByDesc('dihapus_pada')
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
        ];

        return Inertia::render('Dashboard/TongSampah/Index', [
            'items' => $allTrash,
            'stats' => $stats,
            'activeTab' => $activeTab,
            'canManage' => in_array($userRole, ['admin', 'pengurus']),
        ]);
    }

    /**
     * Pulihkan data dari Tong Sampah.
     */
    public function restore(Request $request, string $modul, int $id): RedirectResponse
    {
        $model = $this->getModel($modul, $id);
        if (! $model) {
            return back()->with('error', 'Item tidak ditemukan di tong sampah.');
        }

        $title = $this->getItemTitle($model);
        $model->restore();

        ActivityLogger::log(
            ucfirst($modul),
            'pulihkan',
            "Memulihkan item dari tong sampah: {$title}",
            $request->user()
        );

        return back()->with('success', "Item \"{$title}\" berhasil dipulihkan dari tong sampah!");
    }

    /**
     * Hapus permanen data yang ada di Tong Sampah.
     */
    public function forceDelete(Request $request, string $modul, int $id): RedirectResponse
    {
        $model = $this->getModel($modul, $id);
        if (! $model) {
            return back()->with('error', 'Item tidak ditemukan di tong sampah.');
        }

        $title = $this->getItemTitle($model);
        $model->forceDelete();

        ActivityLogger::log(
            ucfirst($modul),
            'hapus_permanen',
            "Menghapus permanen item: {$title}",
            $request->user()
        );

        return back()->with('success', "Item \"{$title}\" telah dihapus secara permanen dari sistem.");
    }

    /**
     * Kosongkan seluruh isi Tong Sampah.
     */
    public function emptyTrash(Request $request): RedirectResponse
    {
        LaporanKegiatan::onlyTrashed()->forceDelete();
        MateriKegiatan::onlyTrashed()->forceDelete();
        DokumentasiKegiatan::onlyTrashed()->forceDelete();
        Berita::onlyTrashed()->forceDelete();
        User::onlyTrashed()->whereIn('role', ['anggota', 'mentor', 'pengurus'])->forceDelete();
        PendaftaranCalonAnggota::onlyTrashed()->forceDelete();
        Kegiatan::onlyTrashed()->forceDelete();
        NotulensiRapat::onlyTrashed()->forceDelete();

        ActivityLogger::log(
            'Tong Sampah',
            'hapus_permanen',
            'Mengosongkan seluruh isi tong sampah sistem.',
            $request->user()
        );

        return back()->with('success', 'Seluruh isi tong sampah telah dibersihkan secara permanen.');
    }

    /**
     * Helper resolusi model dari modul & ID.
     */
    private function getModel(string $modul, int $id): mixed
    {
        return match (strtolower($modul)) {
            'laporan' => LaporanKegiatan::onlyTrashed()->find($id),
            'materi' => MateriKegiatan::onlyTrashed()->find($id),
            'dokumentasi' => DokumentasiKegiatan::onlyTrashed()->find($id),
            'berita' => Berita::onlyTrashed()->find($id),
            'anggota', 'mentor', 'pengurus' => User::onlyTrashed()->find($id),
            'kredensial' => PendaftaranCalonAnggota::onlyTrashed()->find($id),
            'kumpul-rutin', 'kegiatan' => Kegiatan::onlyTrashed()->find($id),
            'notulensi' => NotulensiRapat::onlyTrashed()->find($id),
            default => null,
        };
    }

    private function getItemTitle(mixed $model): string
    {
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
