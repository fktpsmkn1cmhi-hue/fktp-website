<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\Berita;
use App\Models\KategoriBerita;
use App\Services\ActivityLogger;
use App\Services\DocxNewsParserService;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class BeritaDashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $userRole = is_string($user->role) ? $user->role : $user->role->value;

        if ($userRole === 'anggota') {
            abort(403, 'Akses modul berita internal dibatasi untuk pengurus, mentor, dan admin.');
        }

        $canCreate = in_array($userRole, ['admin', 'pengurus', 'mentor']);
        $showTrash = $request->boolean('trash');
        $statusFilter = $request->query('status', 'semua');

        $query = Berita::with(['kategori', 'penulis']);

        if ($showTrash) {
            $beritaList = $query->ownedTrash($request->user()->id)->latest('deleted_at')->paginate(10)->withQueryString();
        } else {
            if ($statusFilter === 'draft') {
                $query->where('is_published', false);
            } elseif ($statusFilter === 'published') {
                $query->where('is_published', true)->where('target_audiens', 'publik');
            } elseif ($statusFilter === 'internal') {
                $query->where('target_audiens', '!=', 'publik');
            }
            $beritaList = $query->latest()->paginate(10)->withQueryString();
        }

        $trashCount = Berita::ownedTrash($request->user()->id)->count();
        $kategoriList = KategoriBerita::all();

        $stats = [
            'total' => Berita::count(),
            'published' => Berita::where('is_published', true)->where('target_audiens', 'publik')->count(),
            'draft' => Berita::where('is_published', false)->count(),
            'internal' => Berita::where('target_audiens', '!=', 'publik')->count(),
            'total_pembaca' => Berita::sum('jumlah_pembaca'),
        ];

        $targetAudiensOptions = $userRole === 'mentor'
            ? ['pengurus' => Berita::TARGET_AUDIENS_LABELS['pengurus']]
            : Berita::TARGET_AUDIENS_LABELS;

        return Inertia::render('Dashboard/Berita/Index', [
            'beritaList' => $beritaList,
            'kategoriList' => $kategoriList,
            'stats' => $stats,
            'canCreate' => $canCreate,
            'showTrash' => $showTrash,
            'trashCount' => $trashCount,
            'statusFilter' => $statusFilter,
            'targetAudiensOptions' => $targetAudiensOptions,
        ]);
    }

    public function pengumumanInternal(Request $request): Response
    {
        $user = $request->user();
        $userRole = is_string($user->role) ? $user->role : $user->role->value;

        $pengumumanList = Berita::with(['kategori', 'penulis'])
            ->where('is_published', true)
            ->internalVisibleToRole($userRole)
            ->latest('published_at')
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('Dashboard/Pengumuman/Index', [
            'pengumumanList' => $pengumumanList,
            'targetAudiensLabels' => Berita::TARGET_AUDIENS_LABELS,
            'userRole' => $userRole,
        ]);
    }

    public function togglePublish(Request $request, Berita $berita): RedirectResponse
    {
        $user = $request->user();
        $userRole = is_string($user->role) ? $user->role : $user->role->value;

        if (! in_array($userRole, ['admin', 'pengurus']) && $berita->penulis_id !== $user->id) {
            abort(403, 'Anda tidak memiliki hak akses untuk mengubah status publikasi berita ini.');
        }

        $nextState = ! $berita->is_published;
        $berita->is_published = $nextState;
        $berita->published_at = $nextState ? ($berita->published_at ?? Carbon::now()) : null;
        $berita->save();

        ActivityLogger::log(
            'Berita',
            'edit',
            ($nextState ? 'Menerbitkan' : 'Memindahkan ke draft').": {$berita->judul}",
            $user
        );

        return back()->with('success', $nextState ? 'Berita berhasil diterbitkan!' : 'Berita dipindahkan ke Draft.');
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        $userRole = is_string($user->role) ? $user->role : $user->role->value;

        if (! in_array($userRole, ['admin', 'pengurus', 'mentor'])) {
            abort(403, 'Anda tidak memiliki hak akses untuk mempublikasikan berita.');
        }

        $validated = $request->validate([
            'judul' => ['required', 'string', 'max:255'],
            'kategori_id' => ['required', 'exists:kategori_berita,id'],
            'ringkasan' => ['required', 'string', 'max:500'],
            'konten' => ['required', 'string'],
            'gambar_file' => ['nullable', 'image', 'max:5120'],
            'gambar_url' => ['nullable', 'string', 'max:2048'],
            'caption_gambar' => ['nullable', 'string', 'max:255'],
            'is_featured' => ['nullable', 'boolean'],
            'is_published' => ['nullable', 'boolean'],
            'target_audiens' => ['nullable', 'string', 'in:publik,internal_semua,pengurus,anggota_pengurus,pengurus_mentor'],
            'rincian_prestasi' => ['nullable', 'string', 'max:255'],
            'hashtags' => ['nullable', 'string', 'max:255'],
        ]);

        $gambarUtama = 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80';

        if ($request->hasFile('gambar_file')) {
            $path = $request->file('gambar_file')->store('berita', 'public');
            $gambarUtama = '/storage/'.$path;
        } elseif (! empty($validated['gambar_url'])) {
            $gambarUtama = $validated['gambar_url'];
        }

        $slug = Str::slug($validated['judul']);
        if (Berita::where('slug', $slug)->exists()) {
            $slug .= '-'.Str::lower(Str::random(5));
        }

        $wordCount = str_word_count(strip_tags($validated['konten']));
        $readingTime = max(1, (int) ceil($wordCount / 180)).' Menit Baca';

        $isPublished = array_key_exists('is_published', $validated) ? (bool) $validated['is_published'] : true;
        $targetAudiens = $validated['target_audiens'] ?? ($userRole === 'mentor' ? 'pengurus' : 'publik');

        if ($userRole === 'mentor' && $targetAudiens !== 'pengurus') {
            abort(403, 'Mentor hanya diperbolehkan membuat pengumuman internal khusus untuk Pengurus saja.');
        }

        $berita = Berita::create([
            'penulis_id' => $user->id,
            'kategori_id' => $validated['kategori_id'],
            'judul' => $validated['judul'],
            'slug' => $slug,
            'ringkasan' => $validated['ringkasan'],
            'konten' => $validated['konten'],
            'gambar_utama' => $gambarUtama,
            'caption_gambar' => $validated['caption_gambar'] ?? null,
            'estimasi_baca' => $readingTime,
            'jumlah_pembaca' => 0,
            'is_featured' => (bool) ($validated['is_featured'] ?? false),
            'is_published' => $isPublished,
            'target_audiens' => $targetAudiens,
            'published_at' => $isPublished ? Carbon::now() : null,
            'tipe_prestasi' => null,
            'rincian_prestasi' => $validated['rincian_prestasi'] ?? null,
            'hashtags' => $validated['hashtags'] ?? null,
        ]);

        ActivityLogger::log(
            'Berita',
            'tambah',
            "Mempublikasikan artikel berita: {$berita->judul}",
            $user
        );

        ActivityLogger::notifyAdmin(
            'Berita Baru Dipublikasikan',
            "{$user->name} menerbitkan berita \"{$berita->judul}\".",
            'info',
            '/berita/'.$berita->slug
        );

        return back()->with('success', $isPublished ? 'Berita / Pengumuman berhasil diterbitkan!' : 'Berita berhasil disimpan sebagai Draft.');
    }

    public function update(Request $request, Berita $berita): RedirectResponse
    {
        $user = $request->user();
        $userRole = is_string($user->role) ? $user->role : $user->role->value;

        if (! in_array($userRole, ['admin', 'pengurus']) && $berita->penulis_id !== $user->id) {
            abort(403, 'Anda tidak memiliki hak akses untuk mengubah berita ini.');
        }

        $validated = $request->validate([
            'judul' => ['required', 'string', 'max:255'],
            'kategori_id' => ['required', 'exists:kategori_berita,id'],
            'ringkasan' => ['required', 'string', 'max:500'],
            'konten' => ['required', 'string'],
            'gambar_file' => ['nullable', 'image', 'max:5120'],
            'gambar_url' => ['nullable', 'string', 'max:2048'],
            'caption_gambar' => ['nullable', 'string', 'max:255'],
            'is_featured' => ['nullable', 'boolean'],
            'is_published' => ['nullable', 'boolean'],
            'target_audiens' => ['nullable', 'string', 'in:publik,internal_semua,pengurus,anggota_pengurus,pengurus_mentor'],
            'rincian_prestasi' => ['nullable', 'string', 'max:255'],
            'hashtags' => ['nullable', 'string', 'max:255'],
        ]);

        $gambarUtama = $berita->gambar_utama;

        if ($request->hasFile('gambar_file')) {
            $path = $request->file('gambar_file')->store('berita', 'public');
            $gambarUtama = '/storage/'.$path;
        } elseif (! empty($validated['gambar_url'])) {
            $gambarUtama = $validated['gambar_url'];
        }

        $wordCount = str_word_count(strip_tags($validated['konten']));
        $readingTime = max(1, (int) ceil($wordCount / 180)).' Menit Baca';

        $isPublished = (bool) ($validated['is_published'] ?? false);
        $publishedAt = $berita->published_at;
        if ($isPublished && ! $publishedAt) {
            $publishedAt = Carbon::now();
        }

        // Update slug jika judul diubah signifikan
        $slug = $berita->slug;
        if ($berita->judul !== $validated['judul']) {
            $newSlug = Str::slug($validated['judul']);
            if (Berita::where('slug', $newSlug)->where('id', '!=', $berita->id)->exists()) {
                $newSlug .= '-'.Str::lower(Str::random(5));
            }
            $slug = $newSlug;
        }

        $nextTargetAudiens = $validated['target_audiens'] ?? ($berita->target_audiens ?? 'publik');
        if ($userRole === 'mentor' && $nextTargetAudiens !== 'pengurus') {
            abort(403, 'Mentor hanya diperbolehkan membuat atau mengubah pengumuman internal khusus untuk Pengurus saja.');
        }

        $berita->update([
            'kategori_id' => $validated['kategori_id'],
            'judul' => $validated['judul'],
            'slug' => $slug,
            'ringkasan' => $validated['ringkasan'],
            'konten' => $validated['konten'],
            'gambar_utama' => $gambarUtama,
            'caption_gambar' => $validated['caption_gambar'] ?? null,
            'estimasi_baca' => $readingTime,
            'is_featured' => (bool) ($validated['is_featured'] ?? false),
            'is_published' => $isPublished,
            'target_audiens' => $nextTargetAudiens,
            'published_at' => $publishedAt,
            'tipe_prestasi' => null,
            'rincian_prestasi' => $validated['rincian_prestasi'] ?? null,
            'hashtags' => $validated['hashtags'] ?? null,
        ]);

        ActivityLogger::log(
            'Berita',
            'edit',
            "Memperbarui artikel berita: {$berita->judul}",
            $user
        );

        return back()->with('success', 'Berita berhasil diperbarui!');
    }

    public function destroy(Request $request, Berita $berita): RedirectResponse
    {
        $user = $request->user();
        $userRole = is_string($user->role) ? $user->role : $user->role->value;

        if (! in_array($userRole, ['admin', 'pengurus']) && $berita->penulis_id !== $user->id) {
            abort(403, 'Anda tidak memiliki hak akses untuk menghapus berita ini.');
        }

        $judul = $berita->judul;
        $berita->delete();

        ActivityLogger::log(
            'Berita',
            'hapus_ke_tong_sampah',
            "Memindahkan berita \"{$judul}\" ke tong sampah.",
            $user
        );

        return back()->with('success', 'Berita berhasil dipindahkan ke Tong Sampah.');
    }

    /**
     * Impor berita massal melalui file CSV / Excel.
     */
    public function restore(Request $request, int $id): RedirectResponse
    {
        $berita = Berita::ownedTrash($request->user()->id)->findOrFail($id);
        $judul = $berita->judul;
        $berita->restore();

        ActivityLogger::log(
            'Berita',
            'pulihkan',
            "Memulihkan berita \"{$judul}\" dari tong sampah.",
            $request->user()
        );

        return back()->with('success', 'Berita berhasil dipulihkan!');
    }

    public function forceDelete(Request $request, int $id): RedirectResponse
    {
        $berita = Berita::ownedTrash($request->user()->id)->findOrFail($id);
        $judul = $berita->judul;
        $berita->forceDelete();

        ActivityLogger::log(
            'Berita',
            'hapus_permanen',
            "Menghapus permanen berita \"{$judul}\".",
            $request->user()
        );

        return back()->with('success', 'Berita berhasil dihapus permanen.');
    }

    public function importCsv(Request $request): RedirectResponse
    {
        $user = $request->user();
        $userRole = is_string($user->role) ? $user->role : $user->role->value;

        if (! in_array($userRole, ['admin', 'pengurus', 'mentor'])) {
            abort(403, 'Anda tidak memiliki hak akses untuk mengimpor berita.');
        }

        $request->validate([
            'file' => ['required', 'file', 'max:20480'],
        ], [
            'file.required' => 'Berkas dokumen Word (.docx) wajib diunggah.',
            'file.mimes' => 'Format berkas impor harus Microsoft Word (.docx).',
            'file.max' => 'Ukuran berkas maksimal 20 MB.',
        ]);

        $file = $request->file('file');
        $ext = strtolower($file->getClientOriginalExtension());
        if (! in_array($ext, ['docx', 'xlsx', 'csv', 'txt'])) {
            return back()->with('error', 'Format berkas tidak didukung. Harap unggah berkas .docx, .xlsx, atau .csv.');
        }

        $articles = DocxNewsParserService::parse($file);

        if (empty($articles)) {
            return back()->with('error', 'Tidak ada artikel berita yang berhasil dibaca dari berkas yang diunggah.');
        }

        $defaultKategori = KategoriBerita::first();
        $categoriesByName = KategoriBerita::all()->keyBy(fn ($k) => strtolower(trim($k->nama)));

        $importedCount = 0;
        foreach ($articles as $art) {
            $judul = trim($art['judul'] ?? '');
            if (empty($judul)) {
                continue;
            }

            $kategoriInput = strtolower(trim($art['kategori'] ?? ''));
            $kategoriId = $defaultKategori?->id ?? 1;

            if (! empty($kategoriInput) && isset($categoriesByName[$kategoriInput])) {
                $kategoriId = $categoriesByName[$kategoriInput]->id;
            }

            $ringkasan = $art['ringkasan'] ?? '';
            $konten = $art['konten'] ?? '';
            if (empty($konten)) {
                $konten = $ringkasan ?: $judul;
            }
            if (empty($ringkasan)) {
                $ringkasan = Str::limit(strip_tags($konten), 160);
            }

            $slug = Str::slug($judul);
            if (Berita::where('slug', $slug)->exists()) {
                $slug .= '-'.Str::lower(Str::random(5));
            }

            $wordCount = str_word_count(strip_tags($konten));
            $readingTime = max(1, (int) ceil($wordCount / 180)).' Menit Baca';

            $isPublished = $art['is_published'] ?? true;

            Berita::create([
                'penulis_id' => $user->id,
                'kategori_id' => $kategoriId,
                'judul' => $judul,
                'slug' => $slug,
                'ringkasan' => $ringkasan,
                'konten' => $konten,
                'gambar_utama' => $art['gambar_utama'] ?? 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80',
                'caption_gambar' => $art['caption_gambar'] ?? 'Dokumentasi Berita FKTP',
                'estimasi_baca' => $readingTime,
                'jumlah_pembaca' => 0,
                'is_featured' => $art['is_featured'] ?? false,
                'is_published' => $isPublished,
                'published_at' => $isPublished ? Carbon::now() : null,
            ]);

            $importedCount++;
        }

        ActivityLogger::log(
            'Berita',
            'tambah',
            "Mengimpor {$importedCount} berita melalui berkas dokumen.",
            $user
        );

        return back()->with('success', "Berhasil mengimpor {$importedCount} berita ke dalam website FKTP! Konten teks dan foto dokumen berhasil diproses.");
    }

    /**
     * Download template Word (.docx) untuk impor berita lengkap.
     */
    public function templateDocx(Request $request): StreamedResponse
    {
        $userRole = is_string($request->user()->role) ? $request->user()->role : $request->user()->role->value;
        if ($userRole === 'anggota') {
            abort(403, 'Akses modul berita internal dibatasi.');
        }

        return DocxNewsParserService::downloadDocxTemplate();
    }

    /**
     * Ekspor seluruh data berita ke format Microsoft Word (.docx).
     */
    public function exportDocx(Request $request): StreamedResponse
    {
        $userRole = is_string($request->user()->role) ? $request->user()->role : $request->user()->role->value;
        if ($userRole === 'anggota') {
            abort(403, 'Akses modul berita internal dibatasi.');
        }

        $beritaList = Berita::with(['kategori', 'penulis'])->latest()->get();

        return DocxNewsParserService::exportDocx($beritaList);
    }

    /**
     * Ekspor seluruh data berita ke format PDF.
     */
    public function exportPdf(Request $request)
    {
        $userRole = is_string($request->user()->role) ? $request->user()->role : $request->user()->role->value;
        if ($userRole === 'anggota') {
            abort(403, 'Akses modul berita internal dibatasi.');
        }

        $beritaList = Berita::with(['kategori', 'penulis'])->latest()->get();

        $pdf = Pdf::loadView('pdf.berita', [
            'beritaList' => $beritaList,
            'generatedAt' => now()->translatedFormat('d F Y, H:i'),
            'officerName' => $request->user()->name,
        ]);

        $pdf->setPaper('A4', 'portrait');

        return $pdf->download('Data-Berita-FKTP-'.date('Ymd-His').'.pdf');
    }

    /**
     * Download template Excel / CSV (.csv) untuk impor berita.
     */
    public function templateCsv(Request $request): StreamedResponse
    {
        $userRole = is_string($request->user()->role) ? $request->user()->role : $request->user()->role->value;
        if ($userRole === 'anggota') {
            abort(403, 'Akses modul berita internal dibatasi.');
        }

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="Template-Impor-Berita-FKTP.csv"',
        ];

        return response()->stream(function () {
            $handle = fopen('php://output', 'w');
            fprintf($handle, chr(0xEF).chr(0xBB).chr(0xBF));

            fputcsv($handle, ['Judul', 'Kategori', 'Ringkasan', 'Konten', 'Gambar_URL']);
            fputcsv($handle, [
                'Tim Robotika FKTP Raih Medali Emas Kompetisi Inovasi 2026',
                'Prestasi & Juara',
                'Delegasi siswa FKTP berhasil meraih juara pertama dalam kompetisi robotika tingkat nasional.',
                'Pada ajang kompetisi sains dan teknologi tahun 2026, tim robotika FKTP mempersembahkan prototipe inovatif berbasis IoT. Seluruh juri memberikan apresiasi tinggi atas implementasi sistem monitoring cerdas karya pelajar Bandung.',
                'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80',
            ]);
            fputcsv($handle, [
                'Kumpul Rutin Mingguan: Workshop Internet of Things',
                'Kumpul Rutin & Latihan',
                'Anggota FKTP antusias mempelajari pemrograman mikrokontroler dan perakitan sensor cerdas.',
                'Kegiatan kumpul rutin pekan ini diisi dengan workshop perakitan sensor IoT yang dibimbing langsung oleh mentor teknis. Peserta mempraktikkan langsung pembacaan sensor dan pengiriman data secara real-time.',
                'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=80',
            ]);

            fclose($handle);
        }, 200, $headers);
    }

    /**
     * Ekspor seluruh data berita ke format CSV.
     */
    public function exportCsv(Request $request): StreamedResponse
    {
        $userRole = is_string($request->user()->role) ? $request->user()->role : $request->user()->role->value;
        if ($userRole === 'anggota') {
            abort(403, 'Akses modul berita internal dibatasi.');
        }

        $beritaList = Berita::with(['kategori', 'penulis'])->latest()->get();

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="Data-Berita-FKTP-'.date('Ymd-His').'.csv"',
        ];

        return response()->stream(function () use ($beritaList) {
            $handle = fopen('php://output', 'w');
            fprintf($handle, chr(0xEF).chr(0xBB).chr(0xBF));

            fputcsv($handle, ['ID', 'Judul', 'Kategori', 'Penulis', 'Status', 'Tanggal Terbit', 'Jumlah Pembaca', 'Ringkasan', 'URL Gambar']);

            foreach ($beritaList as $item) {
                fputcsv($handle, [
                    $item->id,
                    $item->judul,
                    $item->kategori?->nama ?? 'Umum',
                    $item->penulis?->name ?? 'Admin',
                    $item->is_published ? 'Published' : 'Draft',
                    $item->published_at ? $item->published_at->format('Y-m-d H:i:s') : $item->created_at->format('Y-m-d H:i:s'),
                    $item->jumlah_pembaca,
                    $item->ringkasan,
                    $item->gambar_utama,
                ]);
            }

            fclose($handle);
        }, 200, $headers);
    }
}
