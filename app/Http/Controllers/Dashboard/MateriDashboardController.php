<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\Kegiatan;
use App\Models\MateriKegiatan;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class MateriDashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $showTrash = $request->boolean('trash');

        $materiList = MateriKegiatan::with(['kegiatan', 'uploader'])
            ->latest()
            ->get();
        $query = MateriKegiatan::with(['kegiatan', 'uploader']);

        if ($showTrash) {
            $materiList = $query->ownedTrash($request->user()->id)->latest('deleted_at')->get();
        } else {
            $materiList = $query->latest()->get();
        }

        $trashCount = MateriKegiatan::ownedTrash($request->user()->id)->count();

        $sampleMateri = [];

        $kegiatanList = Kegiatan::select('id', 'nama_kegiatan')->get();

        $userRole = is_string($user->role) ? $user->role : $user->role->value;
        $canUpload = in_array($userRole, ['admin', 'mentor', 'pengurus']);
        $canDelete = in_array($userRole, ['admin', 'pengurus']);

        return Inertia::render('Dashboard/Materi/Index', [
            'materiList' => $materiList,
            'sampleMateri' => $sampleMateri,
            'kegiatanList' => $kegiatanList,
            'canUpload' => $canUpload,
            'canDelete' => $canDelete,
            'showTrash' => $showTrash,
            'trashCount' => $trashCount,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'judul' => ['required', 'string', 'max:255'],
            'kategori' => ['required', 'string', 'max:100'],
            'deskripsi' => ['nullable', 'string', 'max:1000'],
            'kegiatan_id' => ['nullable', 'exists:kegiatan,id'],
            'berkas' => ['nullable', 'file', 'mimes:pdf,doc,docx,xls,xlsx', 'max:20480'],
            'file_url' => ['nullable', 'string', 'max:500'],
        ]);

        $filePath = null;
        $fileUrl = $validated['file_url'] ?? '#';

        if ($request->hasFile('berkas')) {
            $filePath = $request->file('berkas')->store('materi', 'public');
            $fileUrl = Storage::url($filePath);
        }

        $materi = MateriKegiatan::create([
            'uploader_id' => $request->user()->id,
            'kegiatan_id' => $validated['kegiatan_id'] ?? null,
            'judul' => $validated['judul'],
            'slug' => Str::slug($validated['judul']).'-'.Str::lower(Str::random(5)),
            'kategori' => $validated['kategori'],
            'deskripsi' => $validated['deskripsi'] ?? null,
            'file_url' => $fileUrl,
            'file_path' => $filePath,
            'status' => 'published',
        ]);

        ActivityLogger::log(
            'Materi',
            'tambah',
            "Mengunggah materi baru: {$materi->judul}",
            $request->user()
        );

        ActivityLogger::notifyAdmin(
            'Materi Kegiatan Baru',
            "{$request->user()->name} mengunggah materi baru \"{$materi->judul}\".",
            'materi',
            '/dashboard/materi'
        );

        return back()->with('success', 'Materi atau draft berhasil diunggah!');
    }

    public function update(Request $request, MateriKegiatan $materi): RedirectResponse
    {
        $validated = $request->validate([
            'judul' => ['required', 'string', 'max:255'],
            'kategori' => ['required', 'string', 'max:100'],
            'deskripsi' => ['nullable', 'string', 'max:1000'],
            'kegiatan_id' => ['nullable', 'exists:kegiatan,id'],
            'berkas' => ['nullable', 'file', 'mimes:pdf,doc,docx,xls,xlsx', 'max:20480'],
            'file_url' => ['nullable', 'string', 'max:500'],
        ]);

        $fileUrl = $materi->file_url;
        $filePath = $materi->file_path;

        if ($request->hasFile('berkas')) {
            $filePath = $request->file('berkas')->store('materi', 'public');
            $fileUrl = Storage::url($filePath);
        } elseif ($request->filled('file_url')) {
            $fileUrl = $validated['file_url'];
        }

        $materi->update([
            'judul' => $validated['judul'],
            'kategori' => $validated['kategori'],
            'deskripsi' => $validated['deskripsi'] ?? null,
            'kegiatan_id' => $validated['kegiatan_id'] ?? null,
            'file_url' => $fileUrl,
            'file_path' => $filePath,
        ]);

        ActivityLogger::log(
            'Materi',
            'edit',
            "Memperbarui materi: {$materi->judul}",
            $request->user()
        );

        return back()->with('success', 'Materi berhasil diperbarui!');
    }

    public function destroy(Request $request, MateriKegiatan $materi): RedirectResponse
    {
        $userRole = is_string($request->user()->role) ? $request->user()->role : $request->user()->role->value;
        if (! in_array($userRole, ['admin', 'pengurus'])) {
            abort(403, 'Anda tidak memiliki izin untuk menghapus materi.');
        }

        $judul = $materi->judul;
        $materi->delete();

        ActivityLogger::log(
            'Materi',
            'hapus_ke_tong_sampah',
            "Memindahkan materi \"{$judul}\" ke tong sampah.",
            $request->user()
        );

        return back()->with('success', 'Materi berhasil dipindahkan ke Tong Sampah.');
    }

    public function restore(Request $request, int $id): RedirectResponse
    {
        $userRole = is_string($request->user()->role) ? $request->user()->role : $request->user()->role->value;
        if (! in_array($userRole, ['admin', 'pengurus'])) {
            abort(403, 'Anda tidak memiliki izin untuk memulihkan materi.');
        }

        $materi = MateriKegiatan::ownedTrash($request->user()->id)->findOrFail($id);
        $judul = $materi->judul;
        $materi->restore();

        ActivityLogger::log(
            'Materi',
            'pulihkan',
            "Memulihkan materi \"{$judul}\" dari tong sampah.",
            $request->user()
        );

        return back()->with('success', 'Materi berhasil dipulihkan!');
    }

    public function forceDelete(Request $request, int $id): RedirectResponse
    {
        $userRole = is_string($request->user()->role) ? $request->user()->role : $request->user()->role->value;
        if (! in_array($userRole, ['admin', 'pengurus'])) {
            abort(403, 'Anda tidak memiliki izin untuk menghapus permanen materi.');
        }

        $materi = MateriKegiatan::ownedTrash($request->user()->id)->findOrFail($id);
        $judul = $materi->judul;
        $materi->forceDelete();

        ActivityLogger::log(
            'Materi',
            'hapus_permanen',
            "Menghapus permanen materi \"{$judul}\".",
            $request->user()
        );

        return back()->with('success', 'Materi berhasil dihapus permanen.');
    }

    public function export(Request $request): StreamedResponse
    {
        $userRole = is_string($request->user()->role) ? $request->user()->role : $request->user()->role->value;
        if (! in_array($userRole, ['admin', 'pengurus', 'mentor'])) {
            abort(403, 'Anda tidak memiliki izin untuk mengekspor daftar materi.');
        }

        $items = MateriKegiatan::with(['kegiatan', 'uploader'])->latest()->get();
        $filename = 'ekspor_materi_fktp_'.date('Ymd_His').'.csv';

        return response()->streamDownload(function () use ($items) {
            $handle = fopen('php://output', 'w');
            fwrite($handle, "\xEF\xBB\xBF");
            fputcsv($handle, ['No', 'Judul Materi', 'Kategori', 'Kegiatan Terkait', 'Pengunggah', 'Deskripsi', 'Tautan / Berkas', 'Tanggal Unggah'], ';');

            foreach ($items as $idx => $item) {
                fputcsv($handle, [
                    $idx + 1,
                    $item->judul,
                    $item->kategori,
                    $item->kegiatan?->nama_kegiatan ?? '-',
                    $item->uploader?->name ?? '-',
                    $item->deskripsi ?? '-',
                    $item->file_url ?? '-',
                    $item->created_at?->format('Y-m-d H:i') ?? '-',
                ], ';');
            }

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
        ]);
    }

    public function download(MateriKegiatan $materi)
    {
        if ($materi->file_path && Storage::disk('public')->exists($materi->file_path)) {
            $ext = pathinfo($materi->file_path, PATHINFO_EXTENSION);
            $safeName = Str::slug($materi->judul).($ext ? '.'.$ext : '');

            return Storage::disk('public')->download($materi->file_path, $safeName);
        }

        if ($materi->file_url && (str_starts_with($materi->file_url, 'http://') || str_starts_with($materi->file_url, 'https://'))) {
            return redirect()->away($materi->file_url);
        }

        abort(404, 'Berkas materi tidak ditemukan.');
    }
}
