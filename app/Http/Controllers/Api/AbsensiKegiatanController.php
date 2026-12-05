<?php

namespace App\Http\Controllers\Api;

use App\Enums\MetodeAbsensi;
use App\Enums\Role;
use App\Enums\StatusAbsensi;
use App\Http\Controllers\Controller;
use App\Http\Requests\Absensi\AbsenDiwakilkanRequest;
use App\Http\Requests\Absensi\AbsenMandiriRequest;
use App\Http\Requests\Absensi\UpdateAbsensiRequest;
use App\Http\Resources\AbsensiKegiatanResource;
use App\Models\AbsensiKegiatan;
use App\Models\Kegiatan;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AbsensiKegiatanController extends Controller
{
    private const TIMEZONE = 'Asia/Jakarta';

    /**
     * Hitung start dan end Carbon datetime untuk kegiatan dalam zona waktu Asia/Jakarta.
     *
     * @return array{0: Carbon, 1: Carbon}
     */
    private function getKegiatanTimeRange(Kegiatan $kegiatan): array
    {
        $startDate = Carbon::parse($kegiatan->tanggal_mulai)->timezone(self::TIMEZONE)->format('Y-m-d');
        $endDate = $kegiatan->tanggal_selesai
            ? Carbon::parse($kegiatan->tanggal_selesai)->timezone(self::TIMEZONE)->format('Y-m-d')
            : $startDate;

        $waktuMulai = $kegiatan->waktu_mulai ?: '00:00:00';
        $waktuSelesai = $kegiatan->waktu_selesai ?: '23:59:59';

        $startDateTime = Carbon::createFromFormat('Y-m-d H:i:s', "{$startDate} {$waktuMulai}", self::TIMEZONE);
        $endDateTime = Carbon::createFromFormat('Y-m-d H:i:s', "{$endDate} {$waktuSelesai}", self::TIMEZONE);

        return [$startDateTime, $endDateTime];
    }

    /**
     * POST kegiatan/{kegiatan}/absensi : Absen Mandiri
     */
    public function absenMandiri(AbsenMandiriRequest $request, Kegiatan $kegiatan): JsonResponse
    {
        $user = $request->user();

        // Pemanggil harus role anggota atau pengurus
        $roleStr = is_string($user->role) ? $user->role : $user->role?->value;
        if (! in_array($roleStr, [Role::Anggota->value, Role::Pengurus->value], true)) {
            return response()->json([
                'message' => 'Hanya anggota atau pengurus yang dapat melakukan absensi mandiri.',
            ], 403);
        }

        // Harus punya anggota_profiles dengan status 'aktif'
        $profile = $user->anggotaProfile()->first();
        if (! $profile || strtolower(trim($profile->status ?? '')) !== 'aktif') {
            return response()->json([
                'message' => 'Akun anggota Anda belum aktif atau tidak ditemukan.',
            ], 403);
        }

        // Cek rentang waktu kegiatan (Asia/Jakarta)
        [$startDateTime, $endDateTime] = $this->getKegiatanTimeRange($kegiatan);
        $now = Carbon::now(self::TIMEZONE);

        if ($now->lt($startDateTime) || $now->gt($endDateTime)) {
            return response()->json([
                'message' => 'Absensi mandiri hanya dapat dilakukan pada rentang waktu kegiatan berlangsung.',
                'rentang_kegiatan' => [
                    'mulai' => $startDateTime->toIso8601String(),
                    'selesai' => $endDateTime->toIso8601String(),
                    'waktu_saat_ini' => $now->toIso8601String(),
                ],
            ], 422);
        }

        // Cek duplikat awal sebelum simpan
        $exists = AbsensiKegiatan::where('kegiatan_id', $kegiatan->id)
            ->where('user_id', $user->id)
            ->exists();

        if ($exists) {
            return response()->json([
                'message' => 'Anda sudah melakukan absensi pada kegiatan ini.',
            ], 409);
        }

        // Simpan foto bukti di disk private local
        $fotoPath = $request->file('foto')->store('absensi_bukti', 'local');

        try {
            $absensi = DB::transaction(function () use ($kegiatan, $user, $request, $fotoPath, $now) {
                return AbsensiKegiatan::create([
                    'kegiatan_id' => $kegiatan->id,
                    'user_id' => $user->id,
                    'status' => StatusAbsensi::Hadir,
                    'metode' => MetodeAbsensi::Mandiri,
                    'dicatat_oleh' => null,
                    'alasan_diwakilkan' => null,
                    'catatan' => $request->validated('catatan'),
                    'foto_bukti_path' => $fotoPath,
                    'waktu_absen' => $now,
                ]);
            });
        } catch (QueryException $e) {
            // Tangani race condition duplicate key
            Storage::disk('local')->delete($fotoPath);

            return response()->json([
                'message' => 'Anda sudah melakukan absensi pada kegiatan ini.',
            ], 409);
        }

        return (new AbsensiKegiatanResource($absensi->load(['user', 'kegiatan'])))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * POST kegiatan/{kegiatan}/absensi/diwakilkan : Absen Diwakilkan
     */
    public function absenDiwakilkan(AbsenDiwakilkanRequest $request, Kegiatan $kegiatan): JsonResponse
    {
        $pencatat = $request->user();

        // Otorisasi: Admin atau Pengurus berwenang (divisi Pendidikan atau jabatan ketua/wakil/sekretaris/bendahara)
        if (! $pencatat->canRecordDiwakilkan()) {
            return response()->json([
                'message' => 'Anda tidak memiliki wewenang untuk mencatat absensi diwakilkan.',
            ], 403);
        }

        $diabsenUserId = (int) $request->validated('user_id');

        // Pencatat tidak boleh sama dengan user yang diabsen
        if ((int) $pencatat->id === $diabsenUserId) {
            return response()->json([
                'message' => 'Pencatat tidak boleh sama dengan anggota yang diabsen. Silakan gunakan jalur absen mandiri.',
            ], 422);
        }

        // Boleh dilakukan sejak kegiatan dimulai, tanpa batas akhir
        [$startDateTime] = $this->getKegiatanTimeRange($kegiatan);
        $now = Carbon::now(self::TIMEZONE);

        if ($now->lt($startDateTime)) {
            return response()->json([
                'message' => 'Absensi diwakilkan baru dapat dicatat setelah kegiatan dimulai.',
                'waktu_mulai_kegiatan' => $startDateTime->toIso8601String(),
                'waktu_saat_ini' => $now->toIso8601String(),
            ], 422);
        }

        // Cek duplikat absensi
        $exists = AbsensiKegiatan::where('kegiatan_id', $kegiatan->id)
            ->where('user_id', $diabsenUserId)
            ->exists();

        if ($exists) {
            return response()->json([
                'message' => 'Anggota ini sudah memiliki catatan absensi pada kegiatan ini.',
            ], 409);
        }

        $fotoPath = null;
        if ($request->hasFile('foto')) {
            $fotoPath = $request->file('foto')->store('absensi_bukti', 'local');
        }

        try {
            $absensi = DB::transaction(function () use ($kegiatan, $pencatat, $diabsenUserId, $request, $fotoPath, $now) {
                return AbsensiKegiatan::create([
                    'kegiatan_id' => $kegiatan->id,
                    'user_id' => $diabsenUserId,
                    'status' => $request->validated('status'),
                    'metode' => MetodeAbsensi::Diwakilkan,
                    'dicatat_oleh' => $pencatat->id,
                    'alasan_diwakilkan' => $request->validated('alasan_diwakilkan'),
                    'catatan' => $request->validated('catatan'),
                    'foto_bukti_path' => $fotoPath,
                    'waktu_absen' => $now,
                ]);
            });
        } catch (QueryException $e) {
            if ($fotoPath) {
                Storage::disk('local')->delete($fotoPath);
            }

            return response()->json([
                'message' => 'Anggota ini sudah memiliki catatan absensi pada kegiatan ini.',
            ], 409);
        }

        return (new AbsensiKegiatanResource($absensi->load(['user', 'pencatat', 'kegiatan'])))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * GET kegiatan/{kegiatan}/absensi : Daftar absensi kegiatan & anggota aktif yang belum absen
     */
    public function index(Request $request, Kegiatan $kegiatan): JsonResponse
    {
        $user = $request->user();

        if (! $user->canViewAllAbsensi()) {
            return response()->json([
                'message' => 'Anda tidak memiliki hak akses untuk melihat daftar absensi kegiatan ini.',
            ], 403);
        }

        $absensiList = AbsensiKegiatan::with(['user', 'pencatat'])
            ->where('kegiatan_id', $kegiatan->id)
            ->latest('waktu_absen')
            ->get();

        $sudahAbsenUserIds = $absensiList->pluck('user_id')->all();

        // Anggota aktif yang belum absen
        $belumAbsen = User::whereIn('role', [Role::Anggota, Role::Pengurus])
            ->whereHas('anggotaProfile', function ($q) {
                $q->where('status', 'aktif');
            })
            ->whereNotIn('id', $sudahAbsenUserIds)
            ->select('id', 'name', 'username', 'email', 'role')
            ->with(['anggotaProfile:id,user_id,kelas,jurusan,divisi,jabatan'])
            ->get();

        return response()->json([
            'kegiatan' => [
                'id' => $kegiatan->id,
                'nama_kegiatan' => $kegiatan->nama_kegiatan,
                'tanggal_mulai' => $kegiatan->tanggal_mulai,
                'tanggal_selesai' => $kegiatan->tanggal_selesai,
                'waktu_mulai' => $kegiatan->waktu_mulai,
                'waktu_selesai' => $kegiatan->waktu_selesai,
                'total_hadir' => $kegiatan->jumlahHadir(),
            ],
            'total_tercatat' => $absensiList->count(),
            'total_belum_absen' => $belumAbsen->count(),
            'absensi' => AbsensiKegiatanResource::collection($absensiList),
            'belum_absen' => $belumAbsen,
        ]);
    }

    /**
     * GET absensi/saya : Riwayat absensi milik user login
     */
    public function saya(Request $request): JsonResponse
    {
        $user = $request->user();

        $riwayat = AbsensiKegiatan::with(['kegiatan', 'pencatat'])
            ->where('user_id', $user->id)
            ->latest('waktu_absen')
            ->paginate(15);

        return AbsensiKegiatanResource::collection($riwayat)->response();
    }

    /**
     * GET absensi/{absensi}/foto : Tampilkan foto bukti kehadiran
     */
    public function foto(Request $request, AbsensiKegiatan $absensi): StreamedResponse|JsonResponse
    {
        $user = $request->user();

        if (! $user->canViewBuktiFoto($absensi)) {
            return response()->json([
                'message' => 'Anda tidak memiliki hak akses untuk melihat foto bukti ini.',
            ], 403);
        }

        if (empty($absensi->foto_bukti_path) || ! Storage::disk('local')->exists($absensi->foto_bukti_path)) {
            return response()->json([
                'message' => 'Foto bukti tidak ditemukan.',
            ], 404);
        }

        return Storage::disk('local')->response($absensi->foto_bukti_path);
    }

    /**
     * PATCH absensi/{absensi} : Khusus Admin
     */
    public function update(UpdateAbsensiRequest $request, AbsensiKegiatan $absensi): JsonResponse
    {
        $user = $request->user();

        if (! $user->isAdmin()) {
            return response()->json([
                'message' => 'Hanya administrator yang dapat memperbarui data absensi.',
            ], 403);
        }

        $validated = $request->validated();
        $absensi->update($validated);

        return (new AbsensiKegiatanResource($absensi->fresh(['user', 'pencatat', 'kegiatan'])))
            ->response()
            ->setStatusCode(200);
    }

    /**
     * DELETE absensi/{absensi} : Khusus Admin
     */
    public function destroy(Request $request, AbsensiKegiatan $absensi): JsonResponse
    {
        $user = $request->user();

        if (! $user->isAdmin()) {
            return response()->json([
                'message' => 'Hanya administrator yang dapat menghapus data absensi.',
            ], 403);
        }

        if (! empty($absensi->foto_bukti_path)) {
            Storage::disk('local')->delete($absensi->foto_bukti_path);
        }

        $absensi->delete();

        return response()->json([
            'message' => 'Data absensi berhasil dihapus.',
        ], 200);
    }
}
