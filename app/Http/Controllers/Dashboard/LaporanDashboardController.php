<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\Kegiatan;
use App\Models\LaporanKegiatan;
use App\Services\ActivityLogger;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class LaporanDashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $userRole = is_string($user->role) ? $user->role : $user->role->value;

        if ($userRole === 'anggota') {
            abort(403, 'Akses modul laporan terbatas untuk Pengurus dan Pembina.');
        }

        $showTrash = $request->boolean('trash');

        $query = LaporanKegiatan::with(['kegiatan', 'mentor']);

        if ($showTrash) {
            $laporanList = $query->onlyTrashed()->latest('deleted_at')->get();
        } else {
            $laporanList = $query->latest()->get();
        }

        $trashCount = LaporanKegiatan::onlyTrashed()->count();

        $dokumenLaporan = [];

        $kegiatanList = Kegiatan::select('id', 'nama_kegiatan')->get();

        $userJabatan = $user->anggotaProfile?->jabatan;
        // Pengurus dan admin dapat mengunggah laporan; mentor hanya bisa melihat dan mengunduh
        $canUpload = in_array($userRole, ['admin', 'pengurus']);

        return Inertia::render('Dashboard/Laporan/Index', [
            'laporanList' => $laporanList,
            'dokumenLaporan' => $dokumenLaporan,
            'kegiatanList' => $kegiatanList,
            'canUpload' => $canUpload,
            'userRole' => $userRole,
            'userJabatan' => $userJabatan,
            'showTrash' => $showTrash,
            'trashCount' => $trashCount,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $userRole = is_string($request->user()->role) ? $request->user()->role : $request->user()->role->value;
        if (! in_array($userRole, ['admin', 'pengurus'])) {
            abort(403, 'Mentor hanya berhak melihat dan mengunduh laporan. Pengunggahan laporan dikhususkan untuk pengurus.');
        }

        $validated = $request->validate([
            'nama_kegiatan' => ['required', 'string', 'max:255'],
            'kegiatan_id' => ['nullable', 'exists:kegiatan,id'],
            'ringkasan_pelaksanaan' => ['required', 'string', 'max:1000'],
            'kendala' => ['nullable', 'string', 'max:500'],
            'rekomendasi' => ['nullable', 'string', 'max:500'],
            'total_hadir' => ['nullable', 'integer', 'min:0'],
            'berkas' => ['nullable', 'file', 'mimes:pdf,doc,docx,xls,xlsx', 'max:20480'],
            'file_laporan_url' => ['nullable', 'string', 'max:500'],
        ]);

        $kegiatan = ! empty($validated['kegiatan_id']) ? Kegiatan::find($validated['kegiatan_id']) : null;
        $namaKegiatan = $validated['nama_kegiatan'] ?? ($kegiatan?->nama_kegiatan ?? 'Kegiatan');
        $totalHadir = isset($validated['total_hadir']) && $validated['total_hadir'] !== ''
            ? (int) $validated['total_hadir']
            : ($kegiatan ? $kegiatan->jumlahHadir() : 0);

        $fileLaporanUrl = $validated['file_laporan_url'] ?? null;
        if ($request->hasFile('berkas')) {
            $path = $request->file('berkas')->store('laporan', 'public');
            $fileLaporanUrl = Storage::url($path);
        }

        $laporan = LaporanKegiatan::create([
            'nama_kegiatan' => $namaKegiatan,
            'kegiatan_id' => $validated['kegiatan_id'] ?? null,
            'mentor_id' => $request->user()->id,
            'ringkasan_pelaksanaan' => $validated['ringkasan_pelaksanaan'],
            'kendala' => $validated['kendala'] ?? null,
            'rekomendasi' => $validated['rekomendasi'] ?? null,
            'total_hadir' => $totalHadir,
            'file_laporan_url' => $fileLaporanUrl,
        ]);

        ActivityLogger::log(
            'Laporan',
            'tambah',
            "Mengunggah laporan untuk kegiatan: {$namaKegiatan}",
            $request->user()
        );

        ActivityLogger::notifyAdmin(
            'Laporan Kegiatan Baru',
            "{$request->user()->name} mengunggah laporan baru untuk {$namaKegiatan}.",
            'laporan',
            '/dashboard/laporan'
        );

        return back()->with('success', 'Laporan kegiatan berhasil diunggah!');
    }

    public function update(Request $request, LaporanKegiatan $laporan): RedirectResponse
    {
        $userRole = is_string($request->user()->role) ? $request->user()->role : $request->user()->role->value;
        if (! in_array($userRole, ['admin', 'pengurus'])) {
            abort(403, 'Mentor hanya berhak melihat dan mengunduh laporan. Pengunggahan laporan dikhususkan untuk pengurus.');
        }

        $validated = $request->validate([
            'nama_kegiatan' => ['required', 'string', 'max:255'],
            'kegiatan_id' => ['nullable', 'exists:kegiatan,id'],
            'ringkasan_pelaksanaan' => ['required', 'string', 'max:1000'],
            'kendala' => ['nullable', 'string', 'max:500'],
            'rekomendasi' => ['nullable', 'string', 'max:500'],
            'total_hadir' => ['nullable', 'integer', 'min:0'],
            'berkas' => ['nullable', 'file', 'mimes:pdf,doc,docx,xls,xlsx', 'max:20480'],
            'file_laporan_url' => ['nullable', 'string', 'max:500'],
        ]);

        $kegiatan = ! empty($validated['kegiatan_id']) ? Kegiatan::find($validated['kegiatan_id']) : null;
        $namaKegiatan = $validated['nama_kegiatan'] ?? ($kegiatan?->nama_kegiatan ?? $laporan->nama_kegiatan);

        $fileLaporanUrl = $laporan->file_laporan_url;
        if ($request->hasFile('berkas')) {
            $path = $request->file('berkas')->store('laporan', 'public');
            $fileLaporanUrl = Storage::url($path);
        } elseif ($request->filled('file_laporan_url')) {
            $fileLaporanUrl = $validated['file_laporan_url'];
        }

        $laporan->update([
            'nama_kegiatan' => $namaKegiatan,
            'kegiatan_id' => $validated['kegiatan_id'] ?? $laporan->kegiatan_id,
            'ringkasan_pelaksanaan' => $validated['ringkasan_pelaksanaan'],
            'kendala' => $validated['kendala'] ?? null,
            'rekomendasi' => $validated['rekomendasi'] ?? null,
            'total_hadir' => $validated['total_hadir'] ?? $laporan->total_hadir,
            'file_laporan_url' => $fileLaporanUrl,
        ]);

        ActivityLogger::log(
            'Laporan',
            'edit',
            "Memperbarui laporan kegiatan: {$namaKegiatan}",
            $request->user()
        );

        return back()->with('success', 'Laporan kegiatan berhasil diperbarui!');
    }

    public function destroy(Request $request, LaporanKegiatan $laporan): RedirectResponse
    {
        $kegiatanName = $laporan->nama_kegiatan ?? ($laporan->kegiatan?->nama_kegiatan ?? "#{$laporan->id}");
        $laporan->delete();

        ActivityLogger::log(
            'Laporan',
            'hapus_ke_tong_sampah',
            "Memindahkan laporan kegiatan {$kegiatanName} ke tong sampah.",
            $request->user()
        );

        return back()->with('success', 'Laporan berhasil dipindahkan ke Tong Sampah.');
    }

    public function restore(Request $request, int $id): RedirectResponse
    {
        $laporan = LaporanKegiatan::onlyTrashed()->findOrFail($id);
        $kegiatanName = $laporan->nama_kegiatan ?? ($laporan->kegiatan?->nama_kegiatan ?? "#{$laporan->id}");
        $laporan->restore();

        ActivityLogger::log(
            'Laporan',
            'pulihkan',
            "Memulihkan laporan kegiatan {$kegiatanName} dari tong sampah.",
            $request->user()
        );

        return back()->with('success', 'Laporan berhasil dipulihkan!');
    }

    public function forceDelete(Request $request, int $id): RedirectResponse
    {
        $laporan = LaporanKegiatan::onlyTrashed()->findOrFail($id);
        $kegiatanName = $laporan->nama_kegiatan ?? ($laporan->kegiatan?->nama_kegiatan ?? "#{$laporan->id}");
        $laporan->forceDelete();

        ActivityLogger::log(
            'Laporan',
            'hapus_permanen',
            "Menghapus permanen laporan kegiatan {$kegiatanName}.",
            $request->user()
        );

        return back()->with('success', 'Laporan berhasil dihapus permanen.');
    }

    /**
     * Unduh berkas rekapitulasi laporan dalam format PDF.
     */
    public function exportPdf(Request $request)
    {
        $laporanList = LaporanKegiatan::with(['kegiatan', 'mentor'])->latest()->get();

        $pdf = Pdf::loadView('pdf.laporan', [
            'laporanList' => $laporanList,
            'generatedAt' => now()->translatedFormat('d F Y, H:i'),
            'officerName' => $request->user()->name,
        ]);

        $pdf->setPaper('A4', 'portrait');

        return $pdf->download('Laporan-Kegiatan-FKTP-'.date('Ymd-His').'.pdf');
    }
}
