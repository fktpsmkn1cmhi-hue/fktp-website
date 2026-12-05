<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\AgenPercakapan;
use App\Services\JatahAgenService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TanyaAgenDashboardController extends Controller
{
    /**
     * Tampilkan halaman chat interaktif "Tanya Agen" di dashboard.
     */
    public function index(Request $request, JatahAgenService $jatahService): Response
    {
        $user = $request->user();
        $role = is_string($user->role) ? $user->role : $user->role->value;

        $riwayat = AgenPercakapan::where('user_id', $user->id)
            ->latest('id')
            ->take(50)
            ->get()
            ->reverse()
            ->values()
            ->map(function ($item) {
                return [
                    'id' => $item->id,
                    'peran_pengirim' => $item->peran_pengirim,
                    'pesan' => $item->pesan,
                    'created_at' => $item->created_at->toISOString(),
                ];
            });

        return Inertia::render('Dashboard/TanyaAgen/Index', [
            'initialRiwayat' => $riwayat,
            'sisaJatah' => $jatahService->sisaJatah($user, 'chat'),
            'userRole' => $role,
            'userName' => $user->name,
        ]);
    }
}
