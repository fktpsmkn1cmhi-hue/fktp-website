<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Models\Berita;
use App\Models\KategoriBerita;
use App\Models\Kegiatan;
use App\Models\KomentarBerita;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BeritaController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->query('q');
        $tag = $request->query('tag');
        $selectedKategori = $request->query('kategori');
        $periode = $request->query('periode');

        $query = Berita::with(['kategori', 'penulis'])
            ->where('is_published', true)
            ->publicOnly();

        if ($search) {
            $cleanedSearch = ltrim($search, '#');
            $query->where(function ($q) use ($search, $cleanedSearch) {
                $q->where('judul', 'like', "%{$search}%")
                    ->orWhere('ringkasan', 'like', "%{$search}%")
                    ->orWhere('konten', 'like', "%{$search}%")
                    ->orWhere('hashtags', 'like', "%{$search}%")
                    ->orWhere('hashtags', 'like', "%{$cleanedSearch}%");
            });
        }

        if ($tag) {
            $cleanedTag = ltrim($tag, '#');
            $query->where(function ($q) use ($tag, $cleanedTag) {
                $q->where('hashtags', 'like', "%{$tag}%")
                    ->orWhere('hashtags', 'like', "%{$cleanedTag}%");
            });
        }

        if ($selectedKategori && $selectedKategori !== 'all') {
            $query->whereHas('kategori', function ($q) use ($selectedKategori) {
                $q->where('slug', $selectedKategori);
            });
        }

        if ($periode && $periode !== 'all') {
            if ($periode === '2025-mei') {
                $query->whereYear('published_at', 2025)->whereMonth('published_at', 5);
            } elseif ($periode === '2025-apr') {
                $query->whereYear('published_at', 2025)->whereMonth('published_at', 4);
            } elseif ($periode === '2025-mar') {
                $query->whereYear('published_at', 2025)->whereMonth('published_at', 3);
            } elseif ($periode === '2024') {
                $query->whereYear('published_at', 2024);
            }
        }

        $featured = (clone $query)->where('is_featured', true)->latest('published_at')->first();

        $beritaList = $query->latest('published_at')->paginate(6)->withQueryString();
        $kategoriList = KategoriBerita::withCount(['berita' => fn ($q) => $q->where('is_published', true)->publicOnly()])->get();

        $upcomingEvents = Kegiatan::with('kategori')
            ->where('is_public', true)
            ->where('tanggal_mulai', '>=', now()->toDateString())
            ->orderBy('tanggal_mulai')
            ->take(3)
            ->get();

        return Inertia::render('Public/Berita/Index', [
            'featured' => $featured,
            'beritaList' => $beritaList,
            'kategoriList' => $kategoriList,
            'upcomingEvents' => $upcomingEvents,
            'filters' => [
                'q' => $search,
                'tag' => $tag,
                'kategori' => $selectedKategori ?? 'all',
                'periode' => $periode ?? 'all',
            ],
        ]);
    }

    public function show(string $slug): Response
    {
        $berita = Berita::with(['kategori', 'penulis', 'komentar'])
            ->where('slug', $slug)
            ->where('is_published', true)
            ->publicOnly()
            ->firstOrFail();

        $berita->increment('jumlah_pembaca');

        $relatedNews = Berita::with('kategori')
            ->where('is_published', true)
            ->publicOnly()
            ->where('id', '!=', $berita->id)
            ->where('kategori_id', $berita->kategori_id)
            ->latest('published_at')
            ->take(3)
            ->get();

        if ($relatedNews->count() < 3) {
            $fallbackNews = Berita::with('kategori')
                ->where('is_published', true)
                ->publicOnly()
                ->where('id', '!=', $berita->id)
                ->whereNotIn('id', $relatedNews->pluck('id'))
                ->latest('published_at')
                ->take(3 - $relatedNews->count())
                ->get();
            $relatedNews = $relatedNews->merge($fallbackNews);
        }

        $upcomingEvents = Kegiatan::with('kategori')
            ->where('is_public', true)
            ->where('tanggal_mulai', '>=', now()->toDateString())
            ->orderBy('tanggal_mulai')
            ->take(3)
            ->get();

        return Inertia::render('Public/Berita/Show', [
            'berita' => $berita,
            'relatedNews' => $relatedNews,
            'upcomingEvents' => $upcomingEvents,
        ]);
    }

    public function storeKomentar(Request $request, string $slug): RedirectResponse
    {
        $berita = Berita::where('slug', $slug)->firstOrFail();

        $validated = $request->validate([
            'nama' => 'required|string|max:100',
            'kelas_atau_status' => 'nullable|string|max:100',
            'pesan' => 'required|string|max:1000',
        ]);

        KomentarBerita::create([
            'berita_id' => $berita->id,
            'user_id' => $request->user()?->id,
            'nama' => $validated['nama'],
            'kelas_atau_status' => $validated['kelas_atau_status'] ?? 'Pengunjung Warta FKTP',
            'pesan' => $validated['pesan'],
            'is_approved' => true,
        ]);

        return back()->with('success', 'Ucapan apresiasi berhasil dikirim!');
    }
}
