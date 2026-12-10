<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\DokumentasiKegiatan;
use App\Models\Kegiatan;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class DokumentasiDashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $userRole = is_string($user->role) ? $user->role : $user->role->value;
        $restrictToJoinDate = in_array($userRole, ['anggota', 'pengurus'], true);
        $showTrash = $request->boolean('trash');

        $query = DokumentasiKegiatan::with(['kegiatan', 'uploader']);
        if ($restrictToJoinDate && $user->created_at) {
            $query->where('created_at', '>=', $user->created_at);
        }

        if ($showTrash) {
            $dokumentasiList = $query->ownedTrash($request->user()->id)->latest('deleted_at')->paginate(12)->withQueryString();
        } else {
            $dokumentasiList = $query->latest()->paginate(12)->withQueryString();
        }

        $trashCount = DokumentasiKegiatan::ownedTrash($request->user()->id)
            ->when($restrictToJoinDate && $user->created_at, fn ($q) => $q->where('created_at', '>=', $user->created_at))
            ->count();

        $baseStatsQuery = DokumentasiKegiatan::query()
            ->when($restrictToJoinDate && $user->created_at, fn ($q) => $q->where('created_at', '>=', $user->created_at));

        $stats = [
            'total' => (clone $baseStatsQuery)->count(),
            'foto' => (clone $baseStatsQuery)->where('tipe', 'foto')->count(),
            'video' => (clone $baseStatsQuery)->where('tipe', 'video')->count(),
            'kegiatan_terdokumentasi' => (clone $baseStatsQuery)->distinct('kegiatan_id')->count('kegiatan_id'),
        ];

        $kegiatanList = Kegiatan::select('id', 'nama_kegiatan')->get();

        $canUpload = in_array($userRole, ['admin', 'pengurus', 'mentor']);

        return Inertia::render('Dashboard/Dokumentasi/Index', [
            'dokumentasiList' => $dokumentasiList,
            'stats' => $stats,
            'kegiatanList' => $kegiatanList,
            'canUpload' => $canUpload,
            'showTrash' => $showTrash,
            'trashCount' => $trashCount,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'kegiatan_id' => ['nullable', 'exists:kegiatan,id'],
            'judul' => ['required', 'string', 'max:255'],
            'tipe' => ['nullable', 'in:foto,video'],
            'berkas' => ['nullable', 'file', 'mimes:jpeg,png,jpg,webp,gif,mp4,mov,avi,webm,mkv', 'max:51200'],
            'file_path' => ['nullable', 'string', 'max:2048'],
            'caption' => ['nullable', 'string', 'max:1000'],
            'is_public' => ['nullable', 'boolean'],
        ]);

        $filePath = $validated['file_path'] ?? null;
        $tipe = $validated['tipe'] ?? 'foto';

        if ($request->hasFile('berkas')) {
            $file = $request->file('berkas');
            $extension = strtolower($file->getClientOriginalExtension());
            $videoExtensions = ['mp4', 'mov', 'avi', 'webm', 'mkv'];
            $tipe = in_array($extension, $videoExtensions) ? 'video' : 'foto';

            $storedPath = $file->store('dokumentasi', 'public');
            $filePath = Storage::url($storedPath);
        }

        if (empty($filePath)) {
            return back()->withErrors(['berkas' => 'Unggah file foto/video dokumentasi dari perangkat Anda atau masukkan tautan URL.']);
        }

        $dok = DokumentasiKegiatan::create([
            'uploader_id' => $request->user()->id,
            'kegiatan_id' => $validated['kegiatan_id'] ?? null,
            'judul' => $validated['judul'],
            'tipe' => $tipe,
            'file_path' => $filePath,
            'caption' => $validated['caption'] ?? null,
            'is_public' => $validated['is_public'] ?? true,
        ]);

        ActivityLogger::log(
            'Dokumentasi',
            'tambah',
            "Mengunggah dokumentasi: {$dok->judul}",
            $request->user()
        );

        ActivityLogger::notifyAdmin(
            'Dokumentasi Baru',
            "{$request->user()->name} mengunggah dokumentasi \"{$dok->judul}\".",
            'dokumentasi',
            '/dashboard/dokumentasi'
        );

        return back()->with('success', 'Dokumentasi kegiatan berhasil diunggah!');
    }

    public function update(Request $request, DokumentasiKegiatan $dokumentasi): RedirectResponse
    {
        $validated = $request->validate([
            'kegiatan_id' => ['nullable', 'exists:kegiatan,id'],
            'judul' => ['required', 'string', 'max:255'],
            'tipe' => ['nullable', 'in:foto,video'],
            'berkas' => ['nullable', 'file', 'mimes:jpeg,png,jpg,webp,gif,mp4,mov,avi,webm,mkv', 'max:51200'],
            'file_path' => ['nullable', 'string', 'max:2048'],
            'caption' => ['nullable', 'string', 'max:1000'],
            'is_public' => ['nullable', 'boolean'],
        ]);

        $filePath = $validated['file_path'] ?? $dokumentasi->file_path;
        $tipe = $validated['tipe'] ?? $dokumentasi->tipe;

        if ($request->hasFile('berkas')) {
            $file = $request->file('berkas');
            $extension = strtolower($file->getClientOriginalExtension());
            $videoExtensions = ['mp4', 'mov', 'avi', 'webm', 'mkv'];
            $tipe = in_array($extension, $videoExtensions) ? 'video' : 'foto';

            $storedPath = $file->store('dokumentasi', 'public');
            $filePath = Storage::url($storedPath);
        }

        $dokumentasi->update([
            'kegiatan_id' => $validated['kegiatan_id'] ?? null,
            'judul' => $validated['judul'],
            'tipe' => $tipe,
            'file_path' => $filePath,
            'caption' => $validated['caption'] ?? null,
            'is_public' => $validated['is_public'] ?? true,
        ]);

        ActivityLogger::log(
            'Dokumentasi',
            'edit',
            "Memperbarui dokumentasi: {$dokumentasi->judul}",
            $request->user()
        );

        return back()->with('success', 'Dokumentasi berhasil diperbarui!');
    }

    public function destroy(Request $request, DokumentasiKegiatan $dokumentasi): RedirectResponse
    {
        $judul = $dokumentasi->judul;
        $dokumentasi->delete();

        ActivityLogger::log(
            'Dokumentasi',
            'hapus_ke_tong_sampah',
            "Memindahkan dokumentasi \"{$judul}\" ke tong sampah.",
            $request->user()
        );

        return back()->with('success', 'Dokumentasi berhasil dipindahkan ke Tong Sampah.');
    }

    public function restore(Request $request, int $id): RedirectResponse
    {
        $dok = DokumentasiKegiatan::ownedTrash($request->user()->id)->findOrFail($id);
        $judul = $dok->judul;
        $dok->restore();

        ActivityLogger::log(
            'Dokumentasi',
            'pulihkan',
            "Memulihkan dokumentasi \"{$judul}\" dari tong sampah.",
            $request->user()
        );

        return back()->with('success', 'Dokumentasi berhasil dipulihkan!');
    }

    public function forceDelete(Request $request, int $id): RedirectResponse
    {
        $dok = DokumentasiKegiatan::ownedTrash($request->user()->id)->findOrFail($id);
        $judul = $dok->judul;
        $dok->forceDelete();

        ActivityLogger::log(
            'Dokumentasi',
            'hapus_permanen',
            "Menghapus permanen dokumentasi \"{$judul}\".",
            $request->user()
        );

        return back()->with('success', 'Dokumentasi berhasil dihapus permanen.');
    }

    public function download(DokumentasiKegiatan $dokumentasi)
    {
        $path = $dokumentasi->file_path;

        if (! $path) {
            abort(404, 'Berkas dokumentasi tidak ditemukan.');
        }

        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            return redirect()->away($path);
        }

        $relativePath = ltrim(str_replace('/storage/', '', $path), '/');

        if (! Storage::disk('public')->exists($relativePath)) {
            abort(404, 'Berkas dokumentasi tidak ditemukan di penyimpanan.');
        }

        $extension = pathinfo($relativePath, PATHINFO_EXTENSION);
        $safeFilename = str($dokumentasi->judul)->slug().($extension ? '.'.$extension : '');

        return Storage::disk('public')->download($relativePath, $safeFilename);
    }
}
