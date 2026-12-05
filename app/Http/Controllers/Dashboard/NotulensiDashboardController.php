<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\NotulensiRapat;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class NotulensiDashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $showTrash = $request->boolean('trash');

        $notulensiList = NotulensiRapat::with('notulis')
            ->latest('tanggal_rapat')
            ->get();
        $query = NotulensiRapat::with('notulis');

        if ($showTrash) {
            $notulensiList = $query->onlyTrashed()->latest('deleted_at')->get();
        } else {
            $notulensiList = $query->latest('tanggal_rapat')->get();
        }

        $trashCount = NotulensiRapat::onlyTrashed()->count();

        // Sample records jika database masih baru
        $sampleNotulensi = [
            [
                'id' => 201,
                'judul' => 'Notulensi Rapat Pleno Evaluasi Kumpul Rutin & Persiapan Pameran Karya',
                'tipe_rapat' => 'Rapat Pleno',
                'divisi' => 'Seluruh Divisi',
                'tanggal_rapat' => '16 September 2026',
                'tempat' => 'Ruang Workshop FKTP Lt. 2',
                'agenda' => '1. Evaluasi kehadiran kumpul rutin bulan Agustus. 2. Progress persiapan booth pameran teknologi tingkat sekolah. 3. Anggaran pembelian mikrokontroler.',
                'hasil_keputusan' => 'Disepakati pembuatan 3 prototipe utama (Smart Greenhouse, Robot Pembersih, dan Dashboard Presensi RFID). Pengajuan proposal dana diserahkan paling lambat 22 September.',
                'peserta_hadir' => 'Ketua, Sekretaris, Bendahara, Koordinator Divisi Robotika, Multimedia, dan Riset IoT.',
                'notulis_nama' => 'Tiara Zhafirah (Sekretaris)',
            ],
            [
                'id' => 202,
                'judul' => 'Notulensi Koordinasi Divisi Riset IoT: Standardisasi Firmware ESP-IDF & FreeRTOS',
                'tipe_rapat' => 'Rapat Divisi',
                'divisi' => 'Riset IoT',
                'tanggal_rapat' => '09 September 2026',
                'tempat' => 'Lab Komputer & IoT',
                'agenda' => 'Penyusunan modul pemrograman dasar multitasking untuk anggota baru dan konfigurasi broker MQTT lokal.',
                'hasil_keputusan' => 'Modul praktikum akan difinalisasi oleh Mentor Hendra dan dibagikan melalui menu Materi Dashboard sebelum kumpul rutin berikutnya.',
                'peserta_hadir' => 'Mentor IoT, Koordinator Riset, 8 Anggota Divisi IoT.',
                'notulis_nama' => 'Budi Santoso',
            ],
            [
                'id' => 203,
                'judul' => 'Notulensi Rapat Internal Divisi Multimedia: Desain PDH dan Konten Edukasi',
                'tipe_rapat' => 'Rapat Divisi',
                'divisi' => 'Multimedia',
                'tanggal_rapat' => '03 September 2026',
                'tempat' => 'Studio Kreatif Multimedia',
                'agenda' => 'Pemilihan bahan kemeja PDH, palet warna navy/krem, serta jadwal rilis konten tutorial robotika di media sosial.',
                'hasil_keputusan' => 'Draft desain PDH diunggah ke menu Materi & Draft Dashboard untuk voting anggota pengurus.',
                'peserta_hadir' => 'Koordinator Multimedia, Desainer Grafis, Videografer.',
                'notulis_nama' => 'Aisyah Putri',
            ],
        ];

        $stats = [
            'total' => $notulensiList->count() + count($sampleNotulensi),
            'rapat_pleno' => $notulensiList->where('tipe_rapat', 'Rapat Pleno')->count() + 1,
            'rapat_divisi' => $notulensiList->where('tipe_rapat', 'Rapat Divisi')->count() + 2,
            'terbaru' => '16 September 2026',
        ];

        $userRole = is_string($user->role) ? $user->role : $user->role->value;
        $canCreate = in_array($userRole, ['admin', 'pengurus', 'mentor']);

        return Inertia::render('Dashboard/Notulensi/Index', [
            'notulensiList' => $notulensiList,
            'sampleNotulensi' => $sampleNotulensi,
            'stats' => $stats,
            'canCreate' => $canCreate,
            'showTrash' => $showTrash,
            'trashCount' => $trashCount,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'judul' => ['required', 'string', 'max:255'],
            'tipe_rapat' => ['required', 'string', 'max:100'],
            'divisi' => ['nullable', 'string', 'max:100'],
            'tanggal_rapat' => ['required', 'date'],
            'tempat' => ['required', 'string', 'max:255'],
            'agenda' => ['required', 'string'],
            'hasil_keputusan' => ['required', 'string'],
            'peserta_hadir' => ['nullable', 'string', 'max:500'],
            'file_lampiran_url' => ['nullable', 'string', 'max:500'],
        ]);

        $notulensi = NotulensiRapat::create([
            'notulis_id' => $request->user()->id,
            'judul' => $validated['judul'],
            'tipe_rapat' => $validated['tipe_rapat'],
            'divisi' => $validated['divisi'] ?? 'Seluruh Divisi',
            'tanggal_rapat' => $validated['tanggal_rapat'],
            'tempat' => $validated['tempat'],
            'agenda' => $validated['agenda'],
            'hasil_keputusan' => $validated['hasil_keputusan'],
            'peserta_hadir' => $validated['peserta_hadir'] ?? null,
            'file_lampiran_url' => $validated['file_lampiran_url'] ?? null,
        ]);

        ActivityLogger::log(
            'Notulensi',
            'tambah',
            "Mencatat notulensi rapat baru: {$notulensi->judul}",
            $request->user()
        );

        ActivityLogger::notifyAdmin(
            'Notulensi Rapat Baru',
            "{$request->user()->name} mencatat notulensi \"{$notulensi->judul}\".",
            'info',
            '/dashboard/notulensi'
        );

        return back()->with('success', 'Notulensi rapat berhasil disimpan!');
    }

    public function update(Request $request, NotulensiRapat $notulensi): RedirectResponse
    {
        $validated = $request->validate([
            'judul' => ['required', 'string', 'max:255'],
            'tipe_rapat' => ['required', 'string', 'max:100'],
            'divisi' => ['nullable', 'string', 'max:100'],
            'tanggal_rapat' => ['required', 'date'],
            'tempat' => ['required', 'string', 'max:255'],
            'agenda' => ['required', 'string'],
            'hasil_keputusan' => ['required', 'string'],
            'peserta_hadir' => ['nullable', 'string', 'max:500'],
            'file_lampiran_url' => ['nullable', 'string', 'max:500'],
        ]);

        $notulensi->update([
            'judul' => $validated['judul'],
            'tipe_rapat' => $validated['tipe_rapat'],
            'divisi' => $validated['divisi'] ?? $notulensi->divisi,
            'tanggal_rapat' => $validated['tanggal_rapat'],
            'tempat' => $validated['tempat'],
            'agenda' => $validated['agenda'],
            'hasil_keputusan' => $validated['hasil_keputusan'],
            'peserta_hadir' => $validated['peserta_hadir'] ?? $notulensi->peserta_hadir,
            'file_lampiran_url' => $validated['file_lampiran_url'] ?? $notulensi->file_lampiran_url,
        ]);

        ActivityLogger::log(
            'Notulensi',
            'edit',
            "Memperbarui notulensi rapat: {$notulensi->judul}",
            $request->user()
        );

        return back()->with('success', 'Notulensi rapat berhasil diperbarui!');
    }

    public function destroy(Request $request, NotulensiRapat $notulensi): RedirectResponse
    {
        $judul = $notulensi->judul;
        $notulensi->delete();

        ActivityLogger::log(
            'Notulensi',
            'hapus_ke_tong_sampah',
            "Memindahkan notulensi \"{$judul}\" ke tong sampah.",
            $request->user()
        );

        return back()->with('success', 'Notulensi berhasil dipindahkan ke Tong Sampah.');
    }

    public function restore(Request $request, int $id): RedirectResponse
    {
        $notulensi = NotulensiRapat::onlyTrashed()->findOrFail($id);
        $judul = $notulensi->judul;
        $notulensi->restore();

        ActivityLogger::log(
            'Notulensi',
            'pulihkan',
            "Memulihkan notulensi \"{$judul}\" dari tong sampah.",
            $request->user()
        );

        return back()->with('success', 'Notulensi berhasil dipulihkan!');
    }

    public function forceDelete(Request $request, int $id): RedirectResponse
    {
        $notulensi = NotulensiRapat::onlyTrashed()->findOrFail($id);
        $judul = $notulensi->judul;
        $notulensi->forceDelete();

        ActivityLogger::log(
            'Notulensi',
            'hapus_permanen',
            "Menghapus permanen notulensi \"{$judul}\".",
            $request->user()
        );

        return back()->with('success', 'Notulensi berhasil dihapus permanen.');
    }
}
