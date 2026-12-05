<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserHasRole
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user) {
            return redirect()->route('login');
        }

        if ($user->anggotaProfile?->status === 'pasif') {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return redirect()->route('login')->withErrors([
                'login' => 'Akun pengurus Anda saat ini berstatus pasif (dinonaktifkan). Hubungi Admin, Divisi Inti, atau Ketua untuk mengaktifkan kembali akun Anda.',
            ]);
        }

        $userRole = is_string($user->role) ? $user->role : $user->role->value;

        // Support comma separated roles: role:admin,pengurus or role:admin, mentor
        $flattenedRoles = [];
        foreach ($roles as $roleArg) {
            foreach (explode(',', $roleArg) as $subRole) {
                $flattenedRoles[] = trim($subRole);
            }
        }

        if (! in_array($userRole, $flattenedRoles, true)) {
            abort(403, 'Anda tidak memiliki hak akses untuk halaman ini.');
        }

        return $next($request);
    }
}
