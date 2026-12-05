<?php

namespace App\Http\Controllers\Mentor;

use App\Enums\StatusAbsensi;
use App\Enums\StatusKegiatan;
use App\Http\Controllers\Controller;
use App\Models\DokumentasiKegiatan;
use App\Models\Kegiatan;
use App\Models\LaporanKegiatan;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class MentorDashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        $kegiatanBinaan = Kegiatan::with(['kategori', 'laporan', 'dokumentasi'])
            ->withCount(['absensi as hadir_count' => fn ($q) => $q->where('status', StatusAbsensi::Hadir)])
            ->where('mentor_id', $user->id)
            ->orderBy('tanggal_mulai', 'desc')
            ->take(6)
            ->get()
            ->map(function ($k) {
                $hadirLaporan = (int) $k->laporan->sum('total_hadir');
                $k->jumlah_kehadiran = max((int) $k->hadir_count, $hadirLaporan);

                return $k;
            });

        // Data Kumpul & Pertemuan Rutin
        $dataKumpul = Kegiatan::with(['kategori', 'laporan'])
            ->withCount(['absensi as hadir_count' => fn ($q) => $q->where('status', StatusAbsensi::Hadir)])
            ->where(function ($q) use ($user) {
                $q->where('mentor_id', $user->id)
                    ->orWhere('kategori_id', 1); // Kumpul Rutin
            })
            ->orderBy('tanggal_mulai', 'desc')
            ->take(8)
            ->get()
            ->map(function ($k) {
                $hadirLaporan = (int) $k->laporan->sum('total_hadir');
                $k->jumlah_kehadiran = max((int) $k->hadir_count, $hadirLaporan);

                return $k;
            });

        $totalHadirKumpul = $dataKumpul->sum('jumlah_kehadiran');

        $stats = [
            'total_kegiatan_binaan' => Kegiatan::where('mentor_id', $user->id)->count(),
            'kegiatan_aktif' => Kegiatan::where('mentor_id', $user->id)
                ->where('status', StatusKegiatan::Direncanakan)
                ->count(),
            'total_kehadiran' => $totalHadirKumpul,
            'laporan_tersedia' => LaporanKegiatan::whereHas('kegiatan', fn ($q) => $q->where('mentor_id', $user->id))->count(),
            'total_dokumentasi' => DokumentasiKegiatan::whereHas('kegiatan', fn ($q) => $q->where('mentor_id', $user->id))->count(),
        ];

        $kegiatanLainnya = Kegiatan::with(['kategori', 'mentor'])
            ->where(function ($q) use ($user) {
                $q->whereNull('mentor_id')
                    ->orWhere('mentor_id', '!=', $user->id);
            })
            ->latest('tanggal_mulai')
            ->take(4)
            ->get();

        $user->loadMissing('anggotaProfile');

        return Inertia::render('Mentor/Dashboard', [
            'stats' => $stats,
            'kegiatanBinaan' => $kegiatanBinaan,
            'dataKumpul' => $dataKumpul,
            'kegiatanLainnya' => $kegiatanLainnya,
            'mentorProfil' => [
                'name' => $user->name,
                'no_hp' => $user->no_hp ?? '',
                'avatar_url' => $user->avatar_url,
                'jabatan' => $user->anggotaProfile?->jabatan ?: 'Mentor & Pembina',
                'bio' => $user->anggotaProfile?->bio ?? '',
                'keahlian' => $user->anggotaProfile?->keahlian ?? '',
            ],
        ]);
    }

    public function updateProfile(Request $request): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:150'],
            'no_hp' => ['nullable', 'string', 'max:20'],
            'jabatan' => ['nullable', 'string', 'max:100'],
            'bio' => ['nullable', 'string', 'max:1000'],
            'keahlian' => ['nullable', 'string', 'max:300'],
            'foto' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'hapus_foto' => ['nullable', 'boolean'],
        ], [
            'name.required' => 'Nama lengkap wajib diisi.',
            'foto.image' => 'Berkas foto harus berupa gambar.',
            'foto.mimes' => 'Format foto harus JPG, PNG, atau WEBP.',
            'foto.max' => 'Ukuran foto maksimal 5 MB.',
        ]);

        $user->name = strip_tags(trim($validated['name']));
        $user->no_hp = ! empty($validated['no_hp']) ? trim($validated['no_hp']) : null;

        if ($request->hasFile('foto')) {
            if ($user->avatar_url && str_starts_with($user->avatar_url, '/storage/')) {
                $old = substr($user->avatar_url, strlen('/storage/'));
                if ($old !== '' && Storage::disk('public')->exists($old)) {
                    Storage::disk('public')->delete($old);
                }
            }
            $storedPath = $request->file('foto')->store('avatars', 'public');
            $user->avatar_url = '/storage/'.$storedPath;
        } elseif ($request->boolean('hapus_foto')) {
            if ($user->avatar_url && str_starts_with($user->avatar_url, '/storage/')) {
                $old = substr($user->avatar_url, strlen('/storage/'));
                if ($old !== '' && Storage::disk('public')->exists($old)) {
                    Storage::disk('public')->delete($old);
                }
            }
            $user->avatar_url = null;
        }

        $user->save();

        $user->anggotaProfile()->updateOrCreate(
            ['user_id' => $user->id],
            [
                'kelas' => $user->anggotaProfile?->kelas ?: '-',
                'jurusan' => $user->anggotaProfile?->jurusan ?: '-',
                'jabatan' => ! empty($validated['jabatan']) ? strip_tags(trim($validated['jabatan'])) : 'Mentor & Pembina',
                'bio' => isset($validated['bio']) ? strip_tags(trim($validated['bio'])) : null,
                'keahlian' => isset($validated['keahlian']) ? strip_tags(trim($validated['keahlian'])) : null,
                'status' => 'aktif',
                'onboarding_completed' => true,
            ]
        );

        return back()->with('success', 'Profil mentor berhasil diperbarui!');
    }
}
