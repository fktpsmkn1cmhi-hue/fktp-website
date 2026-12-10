<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\Kegiatan;
use App\Models\LaporanKegiatan;
use App\Models\RiwayatPerubahan;
use App\Models\TemplateLaporan;
use App\Models\TemplateLaporanVersi;
use App\Services\ActivityLogger;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class LaporanDashboardController extends Controller
{
    public const KATEGORI_TEMPLATE = [
        'Laporan Kegiatan',
        'Laporan Keuangan',
        'Proposal',
        'Surat',
        'Lainnya',
    ];

    private function ensureCanView(Request $request): void
    {
        if (! $request->user()?->isPengurusOrPembina()) {
            abort(403, 'Akses modul laporan terbatas untuk Pengurus dan Pembina.');
        }
    }

    private function ensureSekretaris(Request $request): void
    {
        if (! $request->user()?->isSekretaris()) {
            abort(403, 'Hanya Sekretaris yang berwenang mengelola template laporan.');
        }
    }

    private function ensureCanUploadLaporan(Request $request): void
    {
        if (! $request->user()?->canUploadLaporan()) {
            abort(403, 'Hanya Sekretaris dan Bendahara yang berwenang mengunggah atau mengelola hasil laporan.');
        }
    }

    public function index(Request $request): Response
    {
        $this->ensureCanView($request);

        $user = $request->user();
        $userRole = is_string($user->role) ? $user->role : $user->role->value;
        $canManageTemplate = $user->isSekretaris();
        $canManageLaporan = $user->canUploadLaporan();
        $canManage = $canManageTemplate;
        $showTrash = $canManageLaporan && $request->boolean('trash');

        $query = LaporanKegiatan::with(['kegiatan:id,nama_kegiatan', 'mentor:id,name', 'template:id,nama']);

        $laporanCollection = $showTrash
            ? $query->ownedTrash($request->user()->id)->latest('deleted_at')->get()
            : $query->latest()->get();

        $laporanList = $laporanCollection->map(fn (LaporanKegiatan $l) => [
            'id' => $l->id,
            'nama_kegiatan' => $l->nama_kegiatan,
            'kategori' => $l->kategori ?: 'Laporan Kegiatan',
            'periode' => $l->periode ?: '',
            'kegiatan_id' => $l->kegiatan_id,
            'kegiatan' => $l->kegiatan ? ['id' => $l->kegiatan->id, 'nama_kegiatan' => $l->kegiatan->nama_kegiatan] : null,
            'template_laporan_id' => $l->template_laporan_id,
            'template_nama' => $l->template?->nama,
            'mentor' => $l->mentor ? ['id' => $l->mentor->id, 'name' => $l->mentor->name] : null,
            'ringkasan_pelaksanaan' => $l->ringkasan_pelaksanaan,
            'kendala' => $l->kendala,
            'rekomendasi' => $l->rekomendasi,
            'total_hadir' => $l->total_hadir,
            'file_name' => $l->private_file_name,
            'file_size' => $l->private_file_size,
            'has_file' => (bool) ($l->private_file_path || $l->file_laporan_url),
            'download_url' => $l->private_file_path
                ? route('dashboard.laporan.download', $l->id)
                : $l->file_laporan_url,
            'created_at' => $l->created_at?->format('d/m/Y H:i'),
        ])->values();

        $templates = TemplateLaporan::with([
            'activeVersion.uploader:id,name',
            'versions.uploader:id,name',
            'creator:id,name',
        ])
            ->latest('updated_at')
            ->get()
            ->map(function (TemplateLaporan $t) use ($canManage): array {
                $active = $t->activeVersion ?? $t->versions->first();

                return [
                    'id' => $t->id,
                    'nama' => $t->nama,
                    'kategori' => $t->kategori,
                    'deskripsi' => $t->deskripsi ?? '',
                    'active_version_id' => $active?->id,
                    'versi_aktif' => $active?->versi ?? 1,
                    'file_name' => $active?->file_name ?? '-',
                    'file_size' => $active?->file_size ?? 0,
                    'updated_at' => ($active?->created_at ?? $t->updated_at)?->format('d/m/Y H:i'),
                    'download_url' => $active ? route('dashboard.laporan.template.download', $t->id) : null,
                    'versions' => $canManage
                        ? $t->versions->map(fn (TemplateLaporanVersi $v) => [
                            'id' => $v->id,
                            'versi' => $v->versi,
                            'catatan_versi' => $v->catatan_versi ?? '',
                            'file_name' => $v->file_name,
                            'file_size' => $v->file_size,
                            'is_active' => $active?->id === $v->id,
                            'uploaded_by' => $v->uploader?->name ?? '-',
                            'created_at' => $v->created_at?->format('d/m/Y H:i'),
                            'download_url' => route('dashboard.laporan.template.versi.download', $v->id),
                        ])->values()->all()
                        : [],
                ];
            })->values();

        $trashCount = $canManageLaporan ? LaporanKegiatan::ownedTrash($request->user()->id)->count() : 0;
        $kegiatanList = Kegiatan::select('id', 'nama_kegiatan')->orderByDesc('tanggal_mulai')->get();

        return Inertia::render('Dashboard/Laporan/Index', [
            'laporanList' => $laporanList,
            'templateList' => $templates,
            'kategoriOptions' => self::KATEGORI_TEMPLATE,
            'kegiatanList' => $kegiatanList,
            'canUpload' => $canManageLaporan,
            'canManage' => $canManageTemplate,
            'canManageLaporan' => $canManageLaporan,
            'userRole' => $userRole,
            'userJabatan' => $user->anggotaProfile?->jabatan,
            'showTrash' => $showTrash,
            'trashCount' => $trashCount,
        ]);
    }

    public function storeTemplate(Request $request): RedirectResponse
    {
        $this->ensureSekretaris($request);

        $validated = $request->validate([
            'nama' => ['required', 'string', 'min:3', 'max:180'],
            'kategori' => ['required', 'string', Rule::in(self::KATEGORI_TEMPLATE)],
            'deskripsi' => ['nullable', 'string', 'max:1000'],
            'catatan_versi' => ['nullable', 'string', 'max:255'],
            'berkas' => ['required', 'file', 'mimes:docx,xlsx,pdf', 'max:10240'],
        ], [
            'nama.required' => 'Nama template wajib diisi.',
            'kategori.required' => 'Kategori template wajib dipilih.',
            'kategori.in' => 'Kategori template tidak valid.',
            'berkas.required' => 'File template (DOCX, XLSX, atau PDF) wajib diunggah.',
            'berkas.mimes' => 'Format file template hanya mendukung DOCX, XLSX, atau PDF.',
            'berkas.max' => 'Ukuran file template maksimal 10 MB.',
        ]);

        DB::transaction(function () use ($request, $validated): void {
            $file = $request->file('berkas');
            $path = $file->store('private/templates', 'local');

            $template = TemplateLaporan::create([
                'nama' => strip_tags(trim($validated['nama'])),
                'kategori' => $validated['kategori'],
                'deskripsi' => ! empty($validated['deskripsi']) ? strip_tags(trim($validated['deskripsi'])) : null,
                'created_by' => $request->user()->id,
            ]);

            $version = TemplateLaporanVersi::create([
                'template_laporan_id' => $template->id,
                'versi' => 1,
                'catatan_versi' => ! empty($validated['catatan_versi']) ? strip_tags(trim($validated['catatan_versi'])) : 'Versi awal',
                'file_path' => $path,
                'file_name' => $file->getClientOriginalName(),
                'mime_type' => $file->getMimeType(),
                'file_size' => $file->getSize(),
                'uploaded_by' => $request->user()->id,
            ]);

            $template->update(['active_version_id' => $version->id]);

            RiwayatPerubahan::catat('laporan', 'TemplateLaporan', $template->id, 'buat', "Mengunggah template baru \"{$template->nama}\" (v1).", $request->user());
            ActivityLogger::log('Laporan', 'tambah', "Mengunggah template laporan: {$template->nama} (v1)", $request->user());
        });

        return back()->with('success', 'Template laporan baru berhasil ditambahkan dan aktif.');
    }

    public function storeTemplateVersion(Request $request, TemplateLaporan $template): RedirectResponse
    {
        $this->ensureSekretaris($request);

        $validated = $request->validate([
            'catatan_versi' => ['nullable', 'string', 'max:255'],
            'berkas' => ['required', 'file', 'mimes:docx,xlsx,pdf', 'max:10240'],
        ], [
            'berkas.required' => 'File versi baru wajib diunggah.',
            'berkas.mimes' => 'Format file hanya mendukung DOCX, XLSX, atau PDF.',
            'berkas.max' => 'Ukuran file maksimal 10 MB.',
        ]);

        DB::transaction(function () use ($request, $template, $validated): void {
            $nextVer = ((int) $template->versions()->max('versi')) + 1;
            $file = $request->file('berkas');
            $path = $file->store('private/templates', 'local');

            $version = TemplateLaporanVersi::create([
                'template_laporan_id' => $template->id,
                'versi' => $nextVer,
                'catatan_versi' => ! empty($validated['catatan_versi']) ? strip_tags(trim($validated['catatan_versi'])) : "Pembaruan v{$nextVer}",
                'file_path' => $path,
                'file_name' => $file->getClientOriginalName(),
                'mime_type' => $file->getMimeType(),
                'file_size' => $file->getSize(),
                'uploaded_by' => $request->user()->id,
            ]);

            $template->update(['active_version_id' => $version->id]);

            RiwayatPerubahan::catat('laporan', 'TemplateLaporan', $template->id, 'versi_baru', "Mengunggah v{$nextVer} untuk template \"{$template->nama}\".", $request->user());
        });

        return back()->with('success', 'Versi terbaru template berhasil diunggah dan diaktifkan.');
    }

    public function activateTemplateVersion(Request $request, TemplateLaporan $template, TemplateLaporanVersi $versi): RedirectResponse
    {
        $this->ensureSekretaris($request);

        if ($versi->template_laporan_id !== $template->id) {
            abort(404);
        }

        $template->update(['active_version_id' => $versi->id]);
        RiwayatPerubahan::catat('laporan', 'TemplateLaporan', $template->id, 'kembalikan_versi', "Mengaktifkan kembali v{$versi->versi} pada template \"{$template->nama}\".", $request->user());

        return back()->with('success', "Versi v{$versi->versi} berhasil dikembalikan sebagai Template Aktif.");
    }

    public function destroyTemplate(Request $request, TemplateLaporan $template): RedirectResponse
    {
        $this->ensureSekretaris($request);
        $nama = $template->nama;
        $template->delete();

        RiwayatPerubahan::catat('laporan', 'TemplateLaporan', $template->id, 'hapus', "Menghapus template \"{$nama}\".", $request->user());

        return back()->with('success', "Template \"{$nama}\" berhasil dihapus.");
    }

    public function downloadActiveTemplate(Request $request, TemplateLaporan $template): BinaryFileResponse
    {
        $this->ensureCanView($request);
        $version = $template->activeVersion ?? $template->versions()->first();

        if (! $version || ! Storage::disk('local')->exists($version->file_path)) {
            abort(404, 'Berkas template tidak ditemukan.');
        }

        return response()->download(
            Storage::disk('local')->path($version->file_path),
            $version->file_name,
            ['X-Content-Type-Options' => 'nosniff']
        );
    }

    public function downloadTemplateVersion(Request $request, TemplateLaporanVersi $versi): BinaryFileResponse
    {
        $this->ensureSekretaris($request);

        if (! Storage::disk('local')->exists($versi->file_path)) {
            abort(404, 'Berkas versi template tidak ditemukan.');
        }

        return response()->download(
            Storage::disk('local')->path($versi->file_path),
            $versi->file_name,
            ['X-Content-Type-Options' => 'nosniff']
        );
    }

    public function downloadLaporan(Request $request, LaporanKegiatan $laporan): BinaryFileResponse
    {
        $this->ensureCanView($request);

        if (! $laporan->private_file_path || ! Storage::disk('local')->exists($laporan->private_file_path)) {
            abort(404, 'Berkas laporan tidak ditemukan.');
        }

        return response()->download(
            Storage::disk('local')->path($laporan->private_file_path),
            $laporan->private_file_name ?: basename($laporan->private_file_path),
            ['X-Content-Type-Options' => 'nosniff']
        );
    }

    public function store(Request $request): RedirectResponse
    {
        $this->ensureCanUploadLaporan($request);

        $validated = $request->validate([
            'nama_kegiatan' => ['required', 'string', 'max:255'],
            'kategori' => ['nullable', 'string', Rule::in(self::KATEGORI_TEMPLATE)],
            'periode' => ['nullable', 'string', 'max:80'],
            'kegiatan_id' => ['nullable', 'exists:kegiatan,id'],
            'template_laporan_id' => ['nullable', 'exists:template_laporan,id'],
            'ringkasan_pelaksanaan' => ['required', 'string', 'max:1000'],
            'kendala' => ['nullable', 'string', 'max:500'],
            'rekomendasi' => ['nullable', 'string', 'max:500'],
            'total_hadir' => ['nullable', 'integer', 'min:0'],
            'berkas' => ['nullable', 'file', 'mimes:docx,xlsx,pdf', 'max:10240'],
            'file_laporan_url' => ['nullable', 'string', 'max:500'],
        ], [
            'nama_kegiatan.required' => 'Judul / nama laporan wajib diisi.',
            'ringkasan_pelaksanaan.required' => 'Ringkasan pelaksanaan wajib diisi.',
            'berkas.mimes' => 'Berkas laporan hanya mendukung format DOCX, XLSX, atau PDF.',
            'berkas.max' => 'Ukuran berkas laporan maksimal 10 MB.',
        ]);

        $kegiatan = ! empty($validated['kegiatan_id']) ? Kegiatan::find($validated['kegiatan_id']) : null;
        $namaKegiatan = strip_tags(trim($validated['nama_kegiatan'] ?? ($kegiatan?->nama_kegiatan ?? 'Laporan')));
        $totalHadir = isset($validated['total_hadir']) && $validated['total_hadir'] !== ''
            ? (int) $validated['total_hadir']
            : ($kegiatan ? $kegiatan->jumlahHadir() : 0);

        $privateFile = [];
        if ($request->hasFile('berkas')) {
            $file = $request->file('berkas');
            $storedPath = $file->store('private/laporan', 'local');
            $privateFile = [
                'private_file_path' => $storedPath,
                'private_file_name' => $file->getClientOriginalName(),
                'private_mime_type' => $file->getMimeType(),
                'private_file_size' => $file->getSize(),
            ];
        }

        $laporan = LaporanKegiatan::create([
            'nama_kegiatan' => $namaKegiatan,
            'kategori' => $validated['kategori'] ?? 'Laporan Kegiatan',
            'periode' => ! empty($validated['periode']) ? strip_tags(trim($validated['periode'])) : null,
            'kegiatan_id' => $validated['kegiatan_id'] ?? null,
            'template_laporan_id' => $validated['template_laporan_id'] ?? null,
            'mentor_id' => $request->user()->id,
            'ringkasan_pelaksanaan' => strip_tags(trim($validated['ringkasan_pelaksanaan'])),
            'kendala' => ! empty($validated['kendala']) ? strip_tags(trim($validated['kendala'])) : null,
            'rekomendasi' => ! empty($validated['rekomendasi']) ? strip_tags(trim($validated['rekomendasi'])) : null,
            'total_hadir' => $totalHadir,
            'file_laporan_url' => $validated['file_laporan_url'] ?? null,
            ...$privateFile,
        ]);

        RiwayatPerubahan::catat('laporan', 'LaporanKegiatan', $laporan->id, 'buat', "Mengunggah laporan \"{$namaKegiatan}\".", $request->user());
        ActivityLogger::log('Laporan', 'tambah', "Mengunggah laporan: {$namaKegiatan}", $request->user());

        return back()->with('success', 'Laporan berhasil diunggah dan diamankan di penyimpanan privat.');
    }

    public function update(Request $request, LaporanKegiatan $laporan): RedirectResponse
    {
        $this->ensureCanUploadLaporan($request);

        $validated = $request->validate([
            'nama_kegiatan' => ['required', 'string', 'max:255'],
            'kategori' => ['nullable', 'string', Rule::in(self::KATEGORI_TEMPLATE)],
            'periode' => ['nullable', 'string', 'max:80'],
            'kegiatan_id' => ['nullable', 'exists:kegiatan,id'],
            'template_laporan_id' => ['nullable', 'exists:template_laporan,id'],
            'ringkasan_pelaksanaan' => ['required', 'string', 'max:1000'],
            'kendala' => ['nullable', 'string', 'max:500'],
            'rekomendasi' => ['nullable', 'string', 'max:500'],
            'total_hadir' => ['nullable', 'integer', 'min:0'],
            'berkas' => ['nullable', 'file', 'mimes:docx,xlsx,pdf', 'max:10240'],
            'file_laporan_url' => ['nullable', 'string', 'max:500'],
        ], [
            'berkas.mimes' => 'Berkas laporan hanya mendukung format DOCX, XLSX, atau PDF.',
            'berkas.max' => 'Ukuran berkas laporan maksimal 10 MB.',
        ]);

        $privateFile = [];
        if ($request->hasFile('berkas')) {
            if ($laporan->private_file_path && Storage::disk('local')->exists($laporan->private_file_path)) {
                Storage::disk('local')->delete($laporan->private_file_path);
            }
            $file = $request->file('berkas');
            $storedPath = $file->store('private/laporan', 'local');
            $privateFile = [
                'private_file_path' => $storedPath,
                'private_file_name' => $file->getClientOriginalName(),
                'private_mime_type' => $file->getMimeType(),
                'private_file_size' => $file->getSize(),
            ];
        }

        $namaKegiatan = strip_tags(trim($validated['nama_kegiatan']));

        $laporan->update([
            'nama_kegiatan' => $namaKegiatan,
            'kategori' => $validated['kategori'] ?? $laporan->kategori,
            'periode' => array_key_exists('periode', $validated) ? ($validated['periode'] ? strip_tags(trim($validated['periode'])) : null) : $laporan->periode,
            'kegiatan_id' => $validated['kegiatan_id'] ?? $laporan->kegiatan_id,
            'template_laporan_id' => $validated['template_laporan_id'] ?? $laporan->template_laporan_id,
            'ringkasan_pelaksanaan' => strip_tags(trim($validated['ringkasan_pelaksanaan'])),
            'kendala' => ! empty($validated['kendala']) ? strip_tags(trim($validated['kendala'])) : null,
            'rekomendasi' => ! empty($validated['rekomendasi']) ? strip_tags(trim($validated['rekomendasi'])) : null,
            'total_hadir' => $validated['total_hadir'] ?? $laporan->total_hadir,
            'file_laporan_url' => $validated['file_laporan_url'] ?? $laporan->file_laporan_url,
            ...$privateFile,
        ]);

        RiwayatPerubahan::catat('laporan', 'LaporanKegiatan', $laporan->id, 'ubah', "Memperbarui laporan \"{$namaKegiatan}\".", $request->user());
        ActivityLogger::log('Laporan', 'edit', "Memperbarui laporan: {$namaKegiatan}", $request->user());

        return back()->with('success', 'Laporan berhasil diperbarui.');
    }

    public function destroy(Request $request, LaporanKegiatan $laporan): RedirectResponse
    {
        $this->ensureCanUploadLaporan($request);
        $kegiatanName = $laporan->nama_kegiatan ?? "#{$laporan->id}";
        $laporan->delete();

        RiwayatPerubahan::catat('laporan', 'LaporanKegiatan', $laporan->id, 'hapus', "Memindahkan laporan \"{$kegiatanName}\" ke tong sampah.", $request->user());
        ActivityLogger::log('Laporan', 'hapus_ke_tong_sampah', "Memindahkan laporan {$kegiatanName} ke tong sampah.", $request->user());

        return back()->with('success', 'Laporan berhasil dipindahkan ke Tong Sampah.');
    }

    public function restore(Request $request, int $id): RedirectResponse
    {
        $this->ensureCanUploadLaporan($request);
        $laporan = LaporanKegiatan::ownedTrash($request->user()->id)->findOrFail($id);
        $laporan->restore();

        return back()->with('success', 'Laporan berhasil dipulihkan.');
    }

    public function forceDelete(Request $request, int $id): RedirectResponse
    {
        $this->ensureCanUploadLaporan($request);
        $laporan = LaporanKegiatan::ownedTrash($request->user()->id)->findOrFail($id);
        if ($laporan->private_file_path && Storage::disk('local')->exists($laporan->private_file_path)) {
            Storage::disk('local')->delete($laporan->private_file_path);
        }
        $laporan->forceDelete();

        return back()->with('success', 'Laporan berhasil dihapus permanen.');
    }

    public function exportPdf(Request $request)
    {
        $this->ensureCanView($request);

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
