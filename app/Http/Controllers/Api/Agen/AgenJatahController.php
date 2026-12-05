<?php

namespace App\Http\Controllers\Api\Agen;

use App\Http\Controllers\Controller;
use App\Services\JatahAgenService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AgenJatahController extends Controller
{
    /**
     * GET /api/agen/jatah-saya
     * Mengembalikan status dan sisa jatah harian seluruh fitur agen untuk pengguna yang login.
     */
    public function index(Request $request, JatahAgenService $jatahService): JsonResponse
    {
        $user = $request->user();
        $daftarJatah = $jatahService->daftarSisaJatah($user);

        return response()->json([
            'message' => 'Informasi jatah pemakaian agen berhasil dimuat.',
            'data' => [
                'user_id' => $user->id,
                'name' => $user->name,
                'role' => is_string($user->role) ? $user->role : $user->role->value,
                'tanggal' => $jatahService->getTodayDate(),
                'is_admin' => $user->isAdmin(),
                'fitur' => $daftarJatah,
            ],
        ]);
    }
}
