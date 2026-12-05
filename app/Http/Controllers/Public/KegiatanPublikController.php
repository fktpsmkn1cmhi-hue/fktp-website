<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Models\Berita;
use App\Models\KategoriKegiatan;
use App\Models\Kegiatan;
use Inertia\Inertia;
use Inertia\Response;

class KegiatanPublikController extends Controller
{
    public function index(): Response
    {
        $kegiatan = Kegiatan::with(['kategori', 'mentor'])
            ->where('is_public', true)
            ->orderBy('tanggal_mulai', 'desc')
            ->paginate(9);

        $kategoriList = KategoriKegiatan::withCount(['kegiatan' => fn ($q) => $q->where('is_public', true)])->get();

        return Inertia::render('Public/Kegiatan/Index', [
            'kegiatanList' => $kegiatan,
            'kategoriList' => $kategoriList,
            'activeMenu' => 'semua',
            'pageTitle' => 'Semua Kegiatan & Agenda FKTP',
            'pageDesc' => 'Daftar kegiatan, jadwal kumpul, dan agenda kegiatan resmi ekstrakurikuler FKTP.',
        ]);
    }

    public function kumpulRutin(): Response
    {
        $kegiatan = Kegiatan::with(['kategori', 'mentor'])
            ->where('is_public', true)
            ->whereHas('kategori', fn ($q) => $q->where('slug', 'kumpul-rutin'))
            ->orderBy('tanggal_mulai', 'desc')
            ->paginate(9);

        return Inertia::render('Public/Kegiatan/Index', [
            'kegiatanList' => $kegiatan,
            'kategoriList' => KategoriKegiatan::all(),
            'activeMenu' => 'kumpul-rutin',
            'pageTitle' => 'Kumpul Rutin Anggota',
            'pageDesc' => 'Informasi sesi latihan mingguan, temu anggota, dan pemantapan program divisi FKTP.',
        ]);
    }

    public function eventKhusus(): Response
    {
        $kegiatan = Kegiatan::with(['kategori', 'mentor'])
            ->where('is_public', true)
            ->whereHas('kategori', fn ($q) => $q->where('slug', 'event-khusus'))
            ->orderBy('tanggal_mulai', 'desc')
            ->paginate(9);

        return Inertia::render('Public/Kegiatan/Index', [
            'kegiatanList' => $kegiatan,
            'kategoriList' => KategoriKegiatan::all(),
            'activeMenu' => 'event-khusus',
            'pageTitle' => 'Event Khusus & Kompetisi',
            'pageDesc' => 'Pekan perlombaan, pameran karya cipta inovatif, dan festival perayaan tahunan FKTP.',
        ]);
    }

    public function dokumentasi(): Response
    {
        // Dokumentasi di web publik hanya menampilkan media dari berita publik yang diterbitkan
        $beritaPaginator = Berita::with(['kategori', 'penulis'])
            ->where('is_published', true)
            ->publicOnly()
            ->whereNotNull('gambar_utama')
            ->where('gambar_utama', '!=', '')
            ->latest('published_at')
            ->paginate(12);

        $beritaPaginator->getCollection()->transform(function (Berita $b): array {
            return [
                'id' => $b->id,
                'judul' => $b->judul,
                'file_path' => $b->gambar_utama,
                'tipe' => 'foto',
                'caption' => $b->caption_gambar ?: $b->ringkasan,
                'is_public' => true,
                'created_at' => ($b->published_at ?? $b->created_at)?->toISOString(),
                'berita_slug' => $b->slug,
                'kegiatan' => [
                    'id' => $b->kategori_id,
                    'nama_kegiatan' => $b->kategori?->nama ?? 'Berita FKTP',
                    'tanggal_mulai' => ($b->published_at ?? $b->created_at)?->format('Y-m-d'),
                ],
            ];
        });

        return Inertia::render('Public/Kegiatan/Dokumentasi', [
            'dokumentasiList' => $beritaPaginator,
            'kategoriList' => KategoriKegiatan::all(),
            'activeMenu' => 'dokumentasi',
            'pageTitle' => 'Galeri Dokumentasi Berita',
            'pageDesc' => 'Arsip foto dan dokumentasi resmi yang telah diberitakan di website FKTP SMKN 1 Cimahi.',
        ]);
    }
}
