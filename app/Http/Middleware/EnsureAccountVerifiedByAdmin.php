<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class EnsureAccountVerifiedByAdmin
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user) {
            return redirect()->route('login')->with(
                'error',
                'Silakan masuk terlebih dahulu untuk melihat profil lengkap dan portofolio anggota FKTP.'
            );
        }

        // Pemilik profil / portofolio sendiri selalu diperbolehkan mengakses datanya sendiri
        $routeUser = $request->route('user');
        $routePortofolio = $request->route('portofolio');
        $isOwner = ($routeUser && (int) ($routeUser->id ?? $routeUser) === $user->id)
            || ($routePortofolio && (int) ($routePortofolio->user_id ?? 0) === $user->id);

        if (! $isOwner && ! $user->isVerifiedByAdmin()) {
            if ($request->expectsJson() || $request->routeIs('portofolio.file') || $request->routeIs('portofolio.cover')) {
                abort(403, 'Akunmu menunggu verifikasi');
            }

            return Inertia::render('Public/Profil/PortofolioPending', [
                'message' => 'Akunmu menunggu verifikasi',
                'hasRequestedVerification' => $user->verification_requested_at !== null,
                'requestedAt' => $user->verification_requested_at?->toISOString(),
                'verificationReason' => $user->verification_reason,
            ])->toResponse($request)->setStatusCode(403);
        }

        return $next($request);
    }
}
