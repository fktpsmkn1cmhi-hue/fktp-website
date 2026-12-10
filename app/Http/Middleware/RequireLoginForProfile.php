<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RequireLoginForProfile
{
    /**
     * Mewajibkan login untuk mengakses profil & portofolio (akun apa pun yang login diperbolehkan).
     * Tamu diarahkan ke halaman login dengan pesan khusus dan kembali ke halaman tujuan setelah login.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->user()) {
            if ($request->expectsJson()) {
                return response()->json(['message' => 'Masuk dulu untuk melihat profil'], 401);
            }

            return redirect()->guest(route('login'))->with('error', 'Masuk dulu untuk melihat profil');
        }

        return $next($request);
    }
}
