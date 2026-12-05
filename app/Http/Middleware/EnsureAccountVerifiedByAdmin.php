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
                'Silakan masuk terlebih dahulu untuk melihat portofolio anggota dan pengurus FKTP.'
            );
        }

        if (! $user->isVerifiedByAdmin()) {
            if ($request->expectsJson() || $request->routeIs('portofolio.file')) {
                abort(403, 'Akunmu menunggu verifikasi');
            }

            return Inertia::render('Public/Profil/PortofolioPending', [
                'message' => 'Akunmu menunggu verifikasi',
                'hasRequestedVerification' => $user->verification_requested_at !== null,
                'requestedAt' => $user->verification_requested_at?->toISOString(),
            ])->toResponse($request)->setStatusCode(403);
        }

        return $next($request);
    }
}
