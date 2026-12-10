<?php

namespace App\Http\Controllers\Dashboard;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Models\NotulensiKomentar;
use App\Models\NotulensiRapat;
use App\Models\NotulensiTindakLanjut;
use App\Models\RiwayatPerubahan;
use App\Models\User;
use App\Services\ActivityLogger;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class NotulensiDashboardController extends Controller
{
    public const JENIS_RAPAT = [
        'Rapat Rutin Sabtu',
        'Rapat Pengurus',
        'Rapat dengan Pembina',
        'Lainnya',
    ];

    private function ensureCanView(Request $request): void
    {
        if (! $request->user()?->isPengurusOrPembina()) {
            abort(403, 'Akses modul Notulensi khusus untuk Pengurus dan Pembina.');
        }
    }

    private function ensureSekretaris(Request $request): void
    {
        if (! $request->user()?->isSekretaris()) {
            abort(403, 'Hanya Sekretaris dan Admin yang berwenang mengelola notulensi rapat.');
        }
    }

    private function ensureNotulensiVisible(Request $request, NotulensiRapat $notulensi): void
    {
        $this->ensureCanView($request);
        if ($notulensi->status === 'draf' && ! $request->user()->isSekretaris()) {
            abort(403, 'Notulensi berstatus Draf hanya dapat dilihat oleh Sekretaris dan Admin.');
        }
    }

    public function index(Request $request): Response
    {
        $this->ensureCanView($request);

        $user = $request->user();
        $canManage = $user->isSekretaris();
        $showTrash = $canManage && $request->boolean('trash');

        $search = trim((string) $request->query('q', ''));
        $jenis = trim((string) $request->query('jenis', ''));
        $tanggalDari = trim((string) $request->query('tanggal_dari', ''));
        $tanggalSampai = trim((string) $request->query('tanggal_sampai', ''));

        $query = NotulensiRapat::with([
            'notulis:id,name',
            'peserta:id,name,role',
            'tindakLanjut.penanggungJawab:id,name',
            'komentar.user:id,name,role',
        ]);

        if (! $canManage) {
            $query->where('status', 'terbit');
        }

        if ($search !== '') {
            $like = '%'.$search.'%';
            $query->where(function ($q) use ($like) {
                $q->where('judul', 'like', $like)
                    ->orWhere('tempat', 'like', $like)
                    ->orWhere('agenda', 'like', $like)
                    ->orWhere('pembahasan', 'like', $like)
                    ->orWhere('hasil_keputusan', 'like', $like);
            });
        }

        if ($jenis !== '') {
            $query->where('tipe_rapat', $jenis);
        }

        if ($tanggalDari !== '') {
            $query->whereDate('tanggal_rapat', '>=', $tanggalDari);
        }

        if ($tanggalSampai !== '') {
            $query->whereDate('tanggal_rapat', '<=', $tanggalSampai);
        }

        $notulensiCollection = $showTrash
            ? $query->ownedTrash($request->user()->id)->latest('deleted_at')->get()
            : $query->latest('tanggal_rapat')->latest('id')->get();

        $riwayatMap = RiwayatPerubahan::with('user:id,name')
            ->where('modul', 'notulensi')
            ->whereIn('entitas_id', $notulensiCollection->pluck('id'))
            ->latest()
            ->get()
            ->groupBy('entitas_id');

        $notulensiList = $notulensiCollection->map(function (NotulensiRapat $n) use ($riwayatMap): array {
            return [
                'id' => $n->id,
                'judul' => $n->judul,
                'tipe_rapat' => $n->tipe_rapat,
                'tanggal_rapat' => $n->tanggal_rapat?->format('Y-m-d'),
                'tanggal_label' => $n->tanggal_rapat?->translatedFormat('d M Y') ?? '-',
                'jam_rapat' => $n->jam_rapat ?? '',
                'tempat' => $n->tempat ?? '',
                'agenda' => $n->agenda ?? '',
                'pembahasan' => $n->pembahasan ?? '',
                'hasil_keputusan' => $n->hasil_keputusan ?? '',
                'status' => $n->status ?? 'terbit',
                'peserta_ids' => $n->peserta->pluck('id')->all(),
                'peserta' => $n->peserta->map(fn (User $p) => [
                    'id' => $p->id,
                    'name' => $p->name,
                    'role' => is_string($p->role) ? $p->role : $p->role->value,
                ])->values()->all(),
                'peserta_hadir' => $n->peserta_hadir,
                'lampiran_name' => $n->lampiran_name,
                'lampiran_mime' => $n->lampiran_mime,
                'lampiran_url' => $n->lampiran_path ? route('dashboard.notulensi.lampiran', $n->id) : null,
                'pdf_url' => route('dashboard.notulensi.pdf', $n->id),
                'notulis' => $n->notulis ? ['id' => $n->notulis->id, 'name' => $n->notulis->name] : null,
                'tindak_lanjut' => $n->tindakLanjut->map(fn (NotulensiTindakLanjut $t) => [
                    'id' => $t->id,
                    'uraian' => $t->uraian,
                    'penanggung_jawab_id' => $t->penanggung_jawab_id,
                    'penanggung_jawab_nama' => $t->penanggungJawab?->name ?? $t->penanggung_jawab_nama ?? '-',
                    'tenggat' => $t->tenggat?->format('Y-m-d'),
                    'status' => $t->status,
                ])->values()->all(),
                'komentar' => $n->komentar->map(fn (NotulensiKomentar $k) => [
                    'id' => $k->id,
                    'isi' => $k->isi,
                    'user_id' => $k->user_id,
                    'user_name' => $k->user?->name ?? 'Pengguna',
                    'user_role' => $k->user ? (is_string($k->user->role) ? $k->user->role : $k->user->role->value) : '',
                    'created_at' => $k->created_at?->diffForHumans(),
                ])->values()->all(),
                'riwayat' => ($riwayatMap->get($n->id) ?? collect())->take(10)->map(fn (RiwayatPerubahan $r) => [
                    'id' => $r->id,
                    'aksi' => $r->aksi,
                    'ringkasan' => $r->ringkasan,
                    'user_name' => $r->user?->name ?? 'Sistem',
                    'created_at' => $r->created_at?->format('d/m/Y H:i'),
                ])->values()->all(),
                'updated_at' => $n->updated_at?->format('d/m/Y H:i'),
            ];
        })->values();

        $pesertaOptions = User::query()
            ->whereIn('role', [Role::Admin->value, Role::Pengurus->value, Role::Mentor->value])
            ->with('anggotaProfile:id,user_id,jabatan,divisi')
            ->orderBy('name')
            ->get()
            ->map(fn (User $u) => [
                'id' => $u->id,
                'name' => $u->name,
                'role' => is_string($u->role) ? $u->role : $u->role->value,
                'jabatan' => $u->anggotaProfile?->jabatan ?: (is_string($u->role) ? ucfirst($u->role) : ucfirst($u->role->value)),
                'divisi' => $u->anggotaProfile?->divisi ?? '',
            ])
            ->values();

        $trashCount = $canManage ? NotulensiRapat::ownedTrash($request->user()->id)->count() : 0;

        $statsQuery = NotulensiRapat::query();
        if (! $canManage) {
            $statsQuery->where('status', 'terbit');
        }

        $stats = [
            'total' => (clone $statsQuery)->count(),
            'terbit' => (clone $statsQuery)->where('status', 'terbit')->count(),
            'draf' => $canManage ? NotulensiRapat::where('status', 'draf')->count() : 0,
            'rutin_sabtu' => (clone $statsQuery)->where('tipe_rapat', 'Rapat Rutin Sabtu')->count(),
        ];

        return Inertia::render('Dashboard/Notulensi/Index', [
            'notulensiList' => $notulensiList,
            'pesertaOptions' => $pesertaOptions,
            'jenisOptions' => self::JENIS_RAPAT,
            'stats' => $stats,
            'canManage' => $canManage,
            'showTrash' => $showTrash,
            'trashCount' => $trashCount,
            'filters' => [
                'q' => $search,
                'jenis' => $jenis,
                'tanggal_dari' => $tanggalDari,
                'tanggal_sampai' => $tanggalSampai,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->ensureSekretaris($request);
        $validated = $this->validateNotulensi($request, false);

        $notulensi = DB::transaction(function () use ($request, $validated): NotulensiRapat {
            $lampiran = $this->storeLampiran($request);

            $pesertaIds = $validated['peserta_ids'] ?? [];
            $pesertaNama = ! empty($pesertaIds)
                ? User::whereIn('id', $pesertaIds)->orderBy('name')->pluck('name')->implode(', ')
                : ($validated['peserta_hadir'] ?? null);

            $notulensi = NotulensiRapat::create([
                'notulis_id' => $request->user()->id,
                'judul' => strip_tags(trim($validated['judul'])),
                'tipe_rapat' => $validated['tipe_rapat'],
                'divisi' => 'Seluruh Divisi',
                'tanggal_rapat' => $validated['tanggal_rapat'],
                'jam_rapat' => ! empty($validated['jam_rapat']) ? trim($validated['jam_rapat']) : null,
                'tempat' => strip_tags(trim($validated['tempat'])),
                'agenda' => trim($validated['agenda']),
                'pembahasan' => isset($validated['pembahasan']) ? trim($validated['pembahasan']) : null,
                'hasil_keputusan' => trim($validated['hasil_keputusan'] ?? ''),
                'status' => $validated['status'] ?? 'draf',
                'peserta_hadir' => $pesertaNama,
                ...$lampiran,
            ]);

            if (! empty($pesertaIds)) {
                $notulensi->peserta()->sync($pesertaIds);
            }

            $this->syncTindakLanjut($notulensi, $validated['tindak_lanjut'] ?? []);

            RiwayatPerubahan::catat(
                'notulensi',
                'NotulensiRapat',
                $notulensi->id,
                'buat',
                "Membuat notulensi \"{$notulensi->judul}\" (status: {$notulensi->status}).",
                $request->user()
            );

            ActivityLogger::log('Notulensi', 'tambah', "Membuat notulensi: {$notulensi->judul}", $request->user());

            return $notulensi;
        });

        return back()->with('success', $notulensi->status === 'terbit'
            ? 'Notulensi berhasil diterbitkan untuk pengurus dan pembina.'
            : 'Notulensi berhasil disimpan sebagai draf.');
    }

    public function update(Request $request, NotulensiRapat $notulensi): RedirectResponse
    {
        $this->ensureSekretaris($request);
        $validated = $this->validateNotulensi($request, false);

        DB::transaction(function () use ($request, $notulensi, $validated): void {
            $oldStatus = $notulensi->status;
            $oldJudul = $notulensi->judul;

            $lampiran = [];
            if ($request->hasFile('lampiran')) {
                if ($notulensi->lampiran_path && Storage::disk('local')->exists($notulensi->lampiran_path)) {
                    Storage::disk('local')->delete($notulensi->lampiran_path);
                }
                $lampiran = $this->storeLampiran($request);
            } elseif ($request->boolean('hapus_lampiran')) {
                if ($notulensi->lampiran_path && Storage::disk('local')->exists($notulensi->lampiran_path)) {
                    Storage::disk('local')->delete($notulensi->lampiran_path);
                }
                $lampiran = [
                    'lampiran_path' => null,
                    'lampiran_name' => null,
                    'lampiran_mime' => null,
                    'lampiran_size' => null,
                ];
            }

            $pesertaIds = $validated['peserta_ids'] ?? [];
            $pesertaNama = ! empty($pesertaIds)
                ? User::whereIn('id', $pesertaIds)->orderBy('name')->pluck('name')->implode(', ')
                : $notulensi->peserta_hadir;

            $notulensi->update([
                'judul' => strip_tags(trim($validated['judul'])),
                'tipe_rapat' => $validated['tipe_rapat'],
                'tanggal_rapat' => $validated['tanggal_rapat'],
                'jam_rapat' => ! empty($validated['jam_rapat']) ? trim($validated['jam_rapat']) : null,
                'tempat' => strip_tags(trim($validated['tempat'])),
                'agenda' => trim($validated['agenda']),
                'pembahasan' => isset($validated['pembahasan']) ? trim($validated['pembahasan']) : null,
                'hasil_keputusan' => trim($validated['hasil_keputusan'] ?? ''),
                'status' => $validated['status'] ?? $notulensi->status,
                'peserta_hadir' => $pesertaNama,
                ...$lampiran,
            ]);

            $notulensi->peserta()->sync($pesertaIds);
            $this->syncTindakLanjut($notulensi, $validated['tindak_lanjut'] ?? []);

            $changes = [];
            if ($oldJudul !== $notulensi->judul) {
                $changes[] = "judul menjadi \"{$notulensi->judul}\"";
            }
            if ($oldStatus !== $notulensi->status) {
                $changes[] = "status {$oldStatus} → {$notulensi->status}";
            }
            $summary = 'Memperbarui notulensi'.(! empty($changes) ? ': '.implode(', ', $changes) : " \"{$notulensi->judul}\"");

            RiwayatPerubahan::catat('notulensi', 'NotulensiRapat', $notulensi->id, 'ubah', $summary, $request->user());
            ActivityLogger::log('Notulensi', 'edit', $summary, $request->user());
        });

        return back()->with('success', 'Perubahan notulensi berhasil disimpan.');
    }

    public function autosave(Request $request): JsonResponse
    {
        $this->ensureSekretaris($request);

        $validated = $request->validate([
            'id' => ['nullable', 'integer', 'exists:notulensi_rapat,id'],
            'judul' => ['required', 'string', 'max:255'],
            'tipe_rapat' => ['nullable', 'string', Rule::in(self::JENIS_RAPAT)],
            'tanggal_rapat' => ['nullable', 'date'],
            'jam_rapat' => ['nullable', 'string', 'max:20'],
            'tempat' => ['nullable', 'string', 'max:255'],
            'agenda' => ['nullable', 'string'],
            'pembahasan' => ['nullable', 'string'],
            'hasil_keputusan' => ['nullable', 'string'],
            'peserta_ids' => ['nullable', 'array'],
            'peserta_ids.*' => ['integer', 'exists:users,id'],
        ]);

        $notulensi = DB::transaction(function () use ($request, $validated): NotulensiRapat {
            $payload = [
                'judul' => strip_tags(trim($validated['judul'])),
                'tipe_rapat' => $validated['tipe_rapat'] ?? 'Rapat Rutin Sabtu',
                'divisi' => 'Seluruh Divisi',
                'tanggal_rapat' => $validated['tanggal_rapat'] ?? now()->toDateString(),
                'jam_rapat' => $validated['jam_rapat'] ?? null,
                'tempat' => strip_tags(trim($validated['tempat'] ?? '-')),
                'agenda' => trim($validated['agenda'] ?? '-'),
                'pembahasan' => isset($validated['pembahasan']) ? trim($validated['pembahasan']) : null,
                'hasil_keputusan' => trim($validated['hasil_keputusan'] ?? ''),
            ];

            if (! empty($validated['id'])) {
                $notulensi = NotulensiRapat::findOrFail($validated['id']);
                $notulensi->update($payload);
            } else {
                $notulensi = NotulensiRapat::create([
                    'notulis_id' => $request->user()->id,
                    'status' => 'draf',
                    ...$payload,
                ]);
            }

            if (array_key_exists('peserta_ids', $validated)) {
                $notulensi->peserta()->sync($validated['peserta_ids'] ?? []);
            }

            return $notulensi;
        });

        return response()->json([
            'id' => $notulensi->id,
            'status' => $notulensi->status,
            'saved_at' => now()->format('H:i:s'),
        ]);
    }

    public function storeKomentar(Request $request, NotulensiRapat $notulensi): RedirectResponse
    {
        $this->ensureNotulensiVisible($request, $notulensi);

        $validated = $request->validate([
            'isi' => ['required', 'string', 'min:2', 'max:1000'],
        ], [
            'isi.required' => 'Komentar tidak boleh kosong.',
            'isi.min' => 'Komentar minimal 2 karakter.',
            'isi.max' => 'Komentar maksimal 1000 karakter.',
        ]);

        NotulensiKomentar::create([
            'notulensi_id' => $notulensi->id,
            'user_id' => $request->user()->id,
            'isi' => strip_tags(trim($validated['isi'])),
        ]);

        RiwayatPerubahan::catat(
            'notulensi',
            'NotulensiRapat',
            $notulensi->id,
            'komentar',
            "{$request->user()->name} menambahkan komentar pada notulensi.",
            $request->user()
        );

        return back()->with('success', 'Komentar berhasil ditambahkan.');
    }

    public function downloadLampiran(Request $request, NotulensiRapat $notulensi): BinaryFileResponse
    {
        $this->ensureNotulensiVisible($request, $notulensi);

        if (! $notulensi->lampiran_path || ! Storage::disk('local')->exists($notulensi->lampiran_path)) {
            abort(404, 'Lampiran notulensi tidak ditemukan.');
        }

        return response()->file(Storage::disk('local')->path($notulensi->lampiran_path), [
            'Content-Disposition' => 'inline; filename="'.($notulensi->lampiran_name ?: basename($notulensi->lampiran_path)).'"',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function exportPdf(Request $request, NotulensiRapat $notulensi)
    {
        $this->ensureNotulensiVisible($request, $notulensi);
        $notulensi->load(['notulis', 'peserta', 'tindakLanjut.penanggungJawab']);

        $pdf = Pdf::loadView('pdf.notulensi', [
            'notulensi' => $notulensi,
        ])->setPaper('a4', 'portrait');

        $filename = 'notulensi-'.Str::slug($notulensi->judul).'-'.($notulensi->tanggal_rapat?->format('Ymd') ?? date('Ymd')).'.pdf';

        return $pdf->download($filename);
    }

    public function destroy(Request $request, NotulensiRapat $notulensi): RedirectResponse
    {
        $this->ensureSekretaris($request);
        $judul = $notulensi->judul;
        $notulensi->delete();

        RiwayatPerubahan::catat('notulensi', 'NotulensiRapat', $notulensi->id, 'hapus', "Memindahkan notulensi \"{$judul}\" ke tong sampah.", $request->user());
        ActivityLogger::log('Notulensi', 'hapus_ke_tong_sampah', "Memindahkan notulensi \"{$judul}\" ke tong sampah.", $request->user());

        return back()->with('success', 'Notulensi berhasil dipindahkan ke Tong Sampah.');
    }

    public function restore(Request $request, int $id): RedirectResponse
    {
        $this->ensureSekretaris($request);
        $notulensi = NotulensiRapat::ownedTrash($request->user()->id)->findOrFail($id);
        $notulensi->restore();

        RiwayatPerubahan::catat('notulensi', 'NotulensiRapat', $notulensi->id, 'pulihkan', "Memulihkan notulensi \"{$notulensi->judul}\".", $request->user());

        return back()->with('success', 'Notulensi berhasil dipulihkan.');
    }

    public function forceDelete(Request $request, int $id): RedirectResponse
    {
        $this->ensureSekretaris($request);
        $notulensi = NotulensiRapat::ownedTrash($request->user()->id)->findOrFail($id);
        if ($notulensi->lampiran_path && Storage::disk('local')->exists($notulensi->lampiran_path)) {
            Storage::disk('local')->delete($notulensi->lampiran_path);
        }
        $notulensi->forceDelete();

        return back()->with('success', 'Notulensi berhasil dihapus permanen.');
    }

    /**
     * @return array<string, mixed>
     */
    private function validateNotulensi(Request $request, bool $allowDraftEmpty): array
    {
        return $request->validate([
            'judul' => ['required', 'string', 'min:3', 'max:255'],
            'tipe_rapat' => ['required', 'string', Rule::in(self::JENIS_RAPAT)],
            'tanggal_rapat' => ['required', 'date'],
            'jam_rapat' => ['nullable', 'string', 'max:20'],
            'tempat' => ['required', 'string', 'max:255'],
            'agenda' => [$allowDraftEmpty ? 'nullable' : 'required', 'string'],
            'pembahasan' => ['nullable', 'string'],
            'hasil_keputusan' => ['nullable', 'string'],
            'status' => ['required', 'string', Rule::in(['draf', 'terbit'])],
            'peserta_ids' => ['nullable', 'array'],
            'peserta_ids.*' => ['integer', 'exists:users,id'],
            'peserta_hadir' => ['nullable', 'string', 'max:1000'],
            'tindak_lanjut' => ['nullable', 'array'],
            'tindak_lanjut.*.uraian' => ['required_with:tindak_lanjut', 'string', 'max:500'],
            'tindak_lanjut.*.penanggung_jawab_id' => ['nullable', 'integer', 'exists:users,id'],
            'tindak_lanjut.*.penanggung_jawab_nama' => ['nullable', 'string', 'max:150'],
            'tindak_lanjut.*.tenggat' => ['nullable', 'date'],
            'tindak_lanjut.*.status' => ['nullable', 'string', Rule::in(['belum', 'proses', 'selesai'])],
            'lampiran' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:5120'],
            'hapus_lampiran' => ['nullable', 'boolean'],
        ], [
            'judul.required' => 'Judul rapat wajib diisi.',
            'judul.min' => 'Judul rapat minimal 3 karakter.',
            'tipe_rapat.required' => 'Jenis rapat wajib dipilih.',
            'tipe_rapat.in' => 'Jenis rapat tidak valid.',
            'tanggal_rapat.required' => 'Tanggal rapat wajib diisi.',
            'tempat.required' => 'Tempat rapat wajib diisi.',
            'agenda.required' => 'Agenda rapat wajib diisi.',
            'lampiran.mimes' => 'Lampiran hanya mendukung format PDF, JPG, PNG, atau WEBP.',
            'lampiran.max' => 'Ukuran lampiran maksimal 5 MB.',
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function storeLampiran(Request $request): array
    {
        if (! $request->hasFile('lampiran')) {
            return [];
        }
        $file = $request->file('lampiran');
        $path = $file->store('private/notulensi', 'local');

        return [
            'lampiran_path' => $path,
            'lampiran_name' => $file->getClientOriginalName(),
            'lampiran_mime' => $file->getMimeType(),
            'lampiran_size' => $file->getSize(),
        ];
    }

    /**
     * @param  array<int, array<string, mixed>>  $items
     */
    private function syncTindakLanjut(NotulensiRapat $notulensi, array $items): void
    {
        $notulensi->tindakLanjut()->delete();
        foreach ($items as $row) {
            $uraian = trim((string) ($row['uraian'] ?? ''));
            if ($uraian === '') {
                continue;
            }
            $pjId = ! empty($row['penanggung_jawab_id']) ? (int) $row['penanggung_jawab_id'] : null;
            $pjNama = ! empty($row['penanggung_jawab_nama']) ? strip_tags(trim((string) $row['penanggung_jawab_nama'])) : null;
            if ($pjId && ! $pjNama) {
                $pjNama = User::whereKey($pjId)->value('name');
            }
            $notulensi->tindakLanjut()->create([
                'uraian' => strip_tags($uraian),
                'penanggung_jawab_id' => $pjId,
                'penanggung_jawab_nama' => $pjNama,
                'tenggat' => ! empty($row['tenggat']) ? $row['tenggat'] : null,
                'status' => $row['status'] ?? 'belum',
            ]);
        }
    }
}
