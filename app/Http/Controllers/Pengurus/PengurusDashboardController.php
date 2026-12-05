<?php

namespace App\Http\Controllers\Pengurus;

use App\Enums\Role;
use App\Enums\StatusPendaftaran;
use App\Http\Controllers\Controller;
use App\Models\DokumentasiKegiatan;
use App\Models\Kegiatan;
use App\Models\PendaftaranCalonAnggota;
use App\Models\User;
use Inertia\Inertia;
use Inertia\Response;

class PengurusDashboardController extends Controller
{
    public function index(): Response
    {
        $stats = [
            'total_anggota' => User::where('role', Role::Anggota)->count(),
            'kegiatan_bulan_ini' => Kegiatan::whereMonth('tanggal_mulai', now()->month)
                ->whereYear('tanggal_mulai', now()->year)
                ->count(),
            'pendaftaran_pending' => PendaftaranCalonAnggota::where('status', StatusPendaftaran::MenungguKonfirmasi)->count(),
            'total_dokumentasi' => DokumentasiKegiatan::count(),
        ];

        $kegiatanTerdekat = Kegiatan::with(['kategori', 'mentor'])
            ->where('tanggal_mulai', '>=', now()->toDateString())
            ->orderBy('tanggal_mulai')
            ->take(4)
            ->get();

        $calonAnggotaTerbaru = PendaftaranCalonAnggota::latest()
            ->take(5)
            ->get();

        $dokumentasiTerbaru = DokumentasiKegiatan::with('kegiatan')
            ->latest()
            ->take(4)
            ->get();

        return Inertia::render('Pengurus/Dashboard', [
            'stats' => $stats,
            'kegiatanTerdekat' => $kegiatanTerdekat,
            'calonAnggotaTerbaru' => $calonAnggotaTerbaru,
            'dokumentasiTerbaru' => $dokumentasiTerbaru,
        ]);
    }
}
