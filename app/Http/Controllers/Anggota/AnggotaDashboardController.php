<?php

namespace App\Http\Controllers\Anggota;

use App\Http\Controllers\Controller;
use App\Models\DokumentasiKegiatan;
use App\Models\Kegiatan;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AnggotaDashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $user->load('anggotaProfile');

        $stats = [
            'status_keanggotaan' => $user->anggotaProfile?->status ?? 'aktif',
            'kelas' => $user->anggotaProfile?->kelas ?? 'Siswa FKTP',
            'jurusan' => $user->anggotaProfile?->jurusan ?? 'Pembangunan',
            'angkatan' => $user->anggotaProfile?->angkatan ?? '2025/2026',
            'kegiatan_mendatang' => Kegiatan::where('tanggal_mulai', '>=', now()->toDateString())->count(),
            'total_dokumentasi' => DokumentasiKegiatan::count(),
        ];

        $agendaMendatang = Kegiatan::with(['kategori', 'mentor'])
            ->where('tanggal_mulai', '>=', now()->toDateString())
            ->orderBy('tanggal_mulai')
            ->take(4)
            ->get();

        $dokumentasiTerbaru = DokumentasiKegiatan::with('kegiatan')
            ->latest()
            ->take(4)
            ->get();

        return Inertia::render('Anggota/Dashboard', [
            'profile' => $user->anggotaProfile,
            'stats' => $stats,
            'agendaMendatang' => $agendaMendatang,
            'dokumentasiTerbaru' => $dokumentasiTerbaru,
        ]);
    }
}
