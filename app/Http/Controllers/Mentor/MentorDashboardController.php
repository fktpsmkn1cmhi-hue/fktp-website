<?php

namespace App\Http\Controllers\Mentor;

use App\Enums\StatusAbsensi;
use App\Enums\StatusKegiatan;
use App\Http\Controllers\Controller;
use App\Models\DokumentasiKegiatan;
use App\Models\Kegiatan;
use App\Models\LaporanKegiatan;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MentorDashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        $kegiatanBinaan = Kegiatan::with(['kategori', 'laporan', 'dokumentasi'])
            ->withCount(['absensi as hadir_count' => fn ($q) => $q->where('status', StatusAbsensi::Hadir)])
            ->where('mentor_id', $user->id)
            ->orderBy('tanggal_mulai', 'desc')
            ->take(6)
            ->get()
            ->map(function ($k) {
                $hadirLaporan = (int) $k->laporan->sum('total_hadir');
                $k->jumlah_kehadiran = max((int) $k->hadir_count, $hadirLaporan);

                return $k;
            });

        // Data Kumpul & Pertemuan Rutin
        $dataKumpul = Kegiatan::with(['kategori', 'laporan'])
            ->withCount(['absensi as hadir_count' => fn ($q) => $q->where('status', StatusAbsensi::Hadir)])
            ->where(function ($q) use ($user) {
                $q->where('mentor_id', $user->id)
                    ->orWhere('kategori_id', 1); // Kumpul Rutin
            })
            ->orderBy('tanggal_mulai', 'desc')
            ->take(8)
            ->get()
            ->map(function ($k) {
                $hadirLaporan = (int) $k->laporan->sum('total_hadir');
                $k->jumlah_kehadiran = max((int) $k->hadir_count, $hadirLaporan);

                return $k;
            });

        $totalHadirKumpul = $dataKumpul->sum('jumlah_kehadiran');

        $stats = [
            'total_kegiatan_binaan' => Kegiatan::where('mentor_id', $user->id)->count(),
            'kegiatan_aktif' => Kegiatan::where('mentor_id', $user->id)
                ->where('status', StatusKegiatan::Direncanakan)
                ->count(),
            'total_kehadiran' => $totalHadirKumpul,
            'laporan_tersedia' => LaporanKegiatan::whereHas('kegiatan', fn ($q) => $q->where('mentor_id', $user->id))->count(),
            'total_dokumentasi' => DokumentasiKegiatan::whereHas('kegiatan', fn ($q) => $q->where('mentor_id', $user->id))->count(),
        ];

        $kegiatanLainnya = Kegiatan::with(['kategori', 'mentor'])
            ->where(function ($q) use ($user) {
                $q->whereNull('mentor_id')
                    ->orWhere('mentor_id', '!=', $user->id);
            })
            ->latest('tanggal_mulai')
            ->take(4)
            ->get();

        return Inertia::render('Mentor/Dashboard', [
            'stats' => $stats,
            'kegiatanBinaan' => $kegiatanBinaan,
            'dataKumpul' => $dataKumpul,
            'kegiatanLainnya' => $kegiatanLainnya,
        ]);
    }
}
