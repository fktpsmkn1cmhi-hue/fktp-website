<?php

namespace App\Http\Controllers\Dashboard;

use App\Enums\StatusKegiatan;
use App\Http\Controllers\Controller;
use App\Models\KategoriKegiatan;
use App\Models\Kegiatan;
use App\Models\User;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class KumpulRutinDashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $userRole = is_string($user->role) ? $user->role : $user->role->value;
        $restrictToJoinDate = in_array($userRole, ['anggota', 'pengurus'], true);
        $showTrash = $request->boolean('trash');

        $query = Kegiatan::with(['kategori', 'mentor'])
            ->where(function ($q) {
                $q->where('nama_kegiatan', 'like', '%Kumpul Rutin%')
                    ->orWhereHas('kategori', function ($sub) {
                        $sub->where('nama', 'like', '%Kumpul%')
                            ->orWhere('nama', 'like', '%Rutin%');
                    });
            });

        if ($restrictToJoinDate && $user->created_at) {
            $query->where('created_at', '>=', $user->created_at);
        }

        if ($showTrash) {
            $kumpulRutinList = $query->ownedTrash($request->user()->id)->latest('deleted_at')->get();
        } else {
            $kumpulRutinList = $query->latest('tanggal_mulai')->get();
        }

        $trashCount = Kegiatan::ownedTrash($request->user()->id)
            ->when($restrictToJoinDate && $user->created_at, fn ($q) => $q->where('created_at', '>=', $user->created_at))
            ->count();

        $semuaKegiatanMendatang = Kegiatan::with(['kategori', 'mentor'])
            ->where('tanggal_mulai', '>=', now()->toDateString())
            ->when($restrictToJoinDate && $user->created_at, fn ($q) => $q->where('created_at', '>=', $user->created_at))
            ->orderBy('tanggal_mulai')
            ->take(6)
            ->get();

        $stats = [
            'total_pertemuan' => $kumpulRutinList->count(),
            'pertemuan_selesai' => $kumpulRutinList->where('status', StatusKegiatan::Selesai)->count(),
            'jadwal_mendatang' => $semuaKegiatanMendatang->count(),
            'rata_rata_kehadiran' => '94%',
        ];

        $kategoriList = KategoriKegiatan::all();
        $mentorList = User::where('role', 'mentor')->select('id', 'name')->get();

        $canCreate = in_array($userRole, ['admin', 'pengurus', 'mentor']);

        return Inertia::render('Dashboard/KumpulRutin/Index', [
            'kumpulRutinList' => $kumpulRutinList,
            'semuaKegiatanMendatang' => $semuaKegiatanMendatang,
            'stats' => $stats,
            'kategoriList' => $kategoriList,
            'mentorList' => $mentorList,
            'canCreate' => $canCreate,
            'showTrash' => $showTrash,
            'trashCount' => $trashCount,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'nama_kegiatan' => ['required', 'string', 'max:255'],
            'kategori_id' => ['required', 'exists:kategori_kegiatan,id'],
            'mentor_id' => ['nullable', 'exists:users,id'],
            'deskripsi' => ['required', 'string', 'max:1000'],
            'lokasi' => ['required', 'string', 'max:255'],
            'tanggal_mulai' => ['required', 'date'],
            'waktu_mulai' => ['required', 'string'],
            'waktu_selesai' => ['nullable', 'string'],
            'kuota_peserta' => ['nullable', 'integer', 'min:1'],
        ]);

        $kegiatan = Kegiatan::create([
            'nama_kegiatan' => $validated['nama_kegiatan'],
            'slug' => Str::slug($validated['nama_kegiatan']).'-'.Str::lower(Str::random(5)),
            'kategori_id' => $validated['kategori_id'],
            'mentor_id' => $validated['mentor_id'] ?? null,
            'deskripsi' => $validated['deskripsi'],
            'lokasi' => $validated['lokasi'],
            'tipe_lokasi' => 'offline',
            'tanggal_mulai' => $validated['tanggal_mulai'],
            'waktu_mulai' => $validated['waktu_mulai'],
            'waktu_selesai' => $validated['waktu_selesai'] ?? null,
            'kuota_peserta' => $validated['kuota_peserta'] ?? 50,
            'is_public' => true,
            'status' => StatusKegiatan::Direncanakan,
        ]);

        ActivityLogger::log(
            'Kumpul Rutin',
            'tambah',
            "Menambahkan jadwal kumpul rutin: {$kegiatan->nama_kegiatan}",
            $request->user()
        );

        ActivityLogger::notifyAdmin(
            'Jadwal Kumpul Rutin Baru',
            "Jadwal kumpul rutin \"{$kegiatan->nama_kegiatan}\" telah ditambahkan untuk tanggal {$kegiatan->tanggal_mulai}.",
            'kegiatan',
            '/dashboard/kumpul-rutin'
        );

        return back()->with('success', 'Jadwal kumpul rutin berhasil ditambahkan!');
    }

    public function update(Request $request, Kegiatan $kegiatan): RedirectResponse
    {
        $validated = $request->validate([
            'nama_kegiatan' => ['required', 'string', 'max:255'],
            'kategori_id' => ['required', 'exists:kategori_kegiatan,id'],
            'mentor_id' => ['nullable', 'exists:users,id'],
            'deskripsi' => ['required', 'string', 'max:1000'],
            'lokasi' => ['required', 'string', 'max:255'],
            'tanggal_mulai' => ['required', 'date'],
            'waktu_mulai' => ['required', 'string'],
            'waktu_selesai' => ['nullable', 'string'],
            'kuota_peserta' => ['nullable', 'integer', 'min:1'],
            'status' => ['nullable', 'string'],
        ]);

        $kegiatan->update([
            'nama_kegiatan' => $validated['nama_kegiatan'],
            'kategori_id' => $validated['kategori_id'],
            'mentor_id' => $validated['mentor_id'] ?? null,
            'deskripsi' => $validated['deskripsi'],
            'lokasi' => $validated['lokasi'],
            'tanggal_mulai' => $validated['tanggal_mulai'],
            'waktu_mulai' => $validated['waktu_mulai'],
            'waktu_selesai' => $validated['waktu_selesai'] ?? null,
            'kuota_peserta' => $validated['kuota_peserta'] ?? $kegiatan->kuota_peserta,
            'status' => $validated['status'] ?? $kegiatan->status,
        ]);

        ActivityLogger::log(
            'Kumpul Rutin',
            'edit',
            "Memperbarui jadwal kumpul rutin: {$kegiatan->nama_kegiatan}",
            $request->user()
        );

        return back()->with('success', 'Jadwal kumpul rutin berhasil diperbarui!');
    }

    public function destroy(Request $request, Kegiatan $kegiatan): RedirectResponse
    {
        $name = $kegiatan->nama_kegiatan;
        $kegiatan->delete();

        ActivityLogger::log(
            'Kumpul Rutin',
            'hapus_ke_tong_sampah',
            "Memindahkan jadwal kumpul rutin \"{$name}\" ke tong sampah.",
            $request->user()
        );

        return back()->with('success', 'Jadwal kumpul rutin berhasil dipindahkan ke Tong Sampah.');
    }

    public function restore(Request $request, int $id): RedirectResponse
    {
        $kegiatan = Kegiatan::ownedTrash($request->user()->id)->findOrFail($id);
        $name = $kegiatan->nama_kegiatan;
        $kegiatan->restore();

        ActivityLogger::log(
            'Kumpul Rutin',
            'pulihkan',
            "Memulihkan jadwal kumpul rutin \"{$name}\" dari tong sampah.",
            $request->user()
        );

        return back()->with('success', 'Jadwal kumpul rutin berhasil dipulihkan!');
    }

    public function forceDelete(Request $request, int $id): RedirectResponse
    {
        $kegiatan = Kegiatan::ownedTrash($request->user()->id)->findOrFail($id);
        $name = $kegiatan->nama_kegiatan;
        $kegiatan->forceDelete();

        ActivityLogger::log(
            'Kumpul Rutin',
            'hapus_permanen',
            "Menghapus permanen jadwal kumpul rutin \"{$name}\".",
            $request->user()
        );

        return back()->with('success', 'Jadwal kumpul rutin berhasil dihapus permanen.');
    }
}
