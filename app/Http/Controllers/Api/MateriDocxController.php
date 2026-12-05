<?php

namespace App\Http\Controllers\Api;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Http\Requests\Materi\UploadMateriDocxRequest;
use App\Http\Resources\MateriKegiatanResource;
use App\Jobs\EkstrakTeksMateriJob;
use App\Models\MateriKegiatan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class MateriDocxController extends Controller
{
    /**
     * POST api/materi/upload : Unggah dokumen DOCX khusus Admin, Mentor, dan Pengurus
     */
    public function upload(UploadMateriDocxRequest $request): JsonResponse
    {
        $user = $request->user();
        $roleStr = is_string($user->role) ? $user->role : $user->role?->value;

        if (! in_array($roleStr, [Role::Admin->value, Role::Mentor->value, Role::Pengurus->value], true)) {
            return response()->json([
                'message' => 'Anda tidak memiliki hak akses untuk mengunggah materi.',
            ], 403);
        }

        $validated = $request->validated();

        // Simpan file di disk private 'local' dengan nama acak
        $filePath = $request->file('file')->store('materi_docx', 'local');

        $materi = MateriKegiatan::create([
            'uploader_id' => $user->id,
            'kegiatan_id' => $validated['kegiatan_id'] ?? null,
            'judul' => $validated['judul'],
            'slug' => Str::slug($validated['judul']).'-'.Str::random(6),
            'kategori' => $validated['kategori'],
            'deskripsi' => $validated['deskripsi'] ?? null,
            'file_url' => '#',
            'file_path' => $filePath,
            'status' => 'published',
            'status_ekstraksi' => 'belum',
            'pesan_error_ekstraksi' => null,
        ]);

        // Jalankan queued job ekstraksi teks
        EkstrakTeksMateriJob::dispatch($materi);

        return (new MateriKegiatanResource($materi->load(['uploader', 'kegiatan'])))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * GET api/materi/{materi}/status-ekstraksi : Cek status ekstraksi dokumen materi
     */
    public function statusEkstraksi(Request $request, MateriKegiatan $materi): JsonResponse
    {
        $user = $request->user();
        $roleStr = is_string($user->role) ? $user->role : $user->role?->value;

        if (! in_array($roleStr, [Role::Admin->value, Role::Mentor->value, Role::Pengurus->value, Role::Anggota->value], true)) {
            return response()->json([
                'message' => 'Anda tidak memiliki hak akses untuk melihat status materi.',
            ], 403);
        }

        return response()->json([
            'id' => $materi->id,
            'judul' => $materi->judul,
            'status_ekstraksi' => $materi->status_ekstraksi,
            'pesan_error_ekstraksi' => $materi->pesan_error_ekstraksi,
            'total_bagian_teks' => $materi->teksEkstraksi()->count(),
            'updated_at' => $materi->updated_at?->toIso8601String(),
        ]);
    }

    /**
     * GET api/materi : Daftar materi untuk semua role berhak
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $roleStr = is_string($user->role) ? $user->role : $user->role?->value;

        if (! in_array($roleStr, [Role::Admin->value, Role::Mentor->value, Role::Pengurus->value, Role::Anggota->value], true)) {
            return response()->json([
                'message' => 'Anda tidak memiliki hak akses untuk melihat daftar materi.',
            ], 403);
        }

        $materiList = MateriKegiatan::with(['uploader', 'kegiatan'])
            ->latest()
            ->paginate(15);

        return MateriKegiatanResource::collection($materiList)->response();
    }

    /**
     * GET api/materi/{materi} : Detail materi beserta hasil ekstraksi teks
     */
    public function show(Request $request, MateriKegiatan $materi): JsonResponse
    {
        $user = $request->user();
        $roleStr = is_string($user->role) ? $user->role : $user->role?->value;

        if (! in_array($roleStr, [Role::Admin->value, Role::Mentor->value, Role::Pengurus->value, Role::Anggota->value], true)) {
            return response()->json([
                'message' => 'Anda tidak memiliki hak akses untuk melihat detail materi.',
            ], 403);
        }

        return (new MateriKegiatanResource($materi->load(['uploader', 'kegiatan', 'teksEkstraksi'])))
            ->response();
    }
}
