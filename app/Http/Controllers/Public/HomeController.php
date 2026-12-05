<?php

namespace App\Http\Controllers\Public;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Models\Berita;
use App\Models\KategoriBerita;
use App\Models\Kegiatan;
use App\Models\Portofolio;
use App\Models\User;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function index(): Response
    {
        $featuredNews = Berita::with(['kategori', 'penulis'])
            ->where('is_published', true)
            ->publicOnly()
            ->where('is_featured', true)
            ->latest('published_at')
            ->first();

        if (! $featuredNews) {
            $featuredNews = Berita::with(['kategori', 'penulis'])
                ->where('is_published', true)
                ->publicOnly()
                ->latest('published_at')
                ->first();
        }

        $latestNews = Berita::with('kategori')
            ->where('is_published', true)
            ->publicOnly()
            ->when($featuredNews, fn ($query) => $query->where('id', '!=', $featuredNews->id))
            ->latest('published_at')
            ->take(6)
            ->get();

        $categories = KategoriBerita::withCount(['berita' => fn ($q) => $q->where('is_published', true)->publicOnly()])->get();

        $upcomingEvents = Kegiatan::with('kategori')
            ->where('is_public', true)
            ->where('tanggal_mulai', '>=', now()->toDateString())
            ->orderBy('tanggal_mulai')
            ->orderBy('waktu_mulai')
            ->take(3)
            ->get();

        $totalTrofiCount = Berita::where('is_published', true)
            ->where(function ($q) {
                $q->whereNotNull('tipe_prestasi')
                    ->orWhereHas('kategori', function ($kq) {
                        $kq->where('slug', 'like', '%prestasi%')
                            ->orWhere('nama', 'like', '%prestasi%');
                    });
            })
            ->count();

        $beritaInovasiCount = Berita::where('is_published', true)
            ->whereHas('kategori', function ($kq) {
                $kq->where('slug', 'like', '%inovasi%')
                    ->orWhere('nama', 'like', '%inovasi%');
            })
            ->count();

        $totalProyekCount = $beritaInovasiCount + Portofolio::count();

        $totalAnggotaCount = User::whereIn('role', [Role::Anggota->value, Role::Pengurus->value])->count();

        return Inertia::render('Public/Home', [
            'featuredNews' => $featuredNews,
            'latestNews' => $latestNews,
            'categories' => $categories,
            'upcomingEvents' => $upcomingEvents,
            'stats' => [
                'totalTropi' => "{$totalTrofiCount} Trofi",
                'totalProyek' => "{$totalProyekCount} Karya",
                'totalAnggota' => "{$totalAnggotaCount} Siswa",
                'totalTrofiCount' => $totalTrofiCount,
                'totalProyekCount' => $totalProyekCount,
                'totalAnggotaCount' => $totalAnggotaCount,
            ],
        ]);
    }
}
