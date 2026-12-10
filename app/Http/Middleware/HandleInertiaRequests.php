<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        if ($user) {
            $user->loadMissing('anggotaProfile');
        }

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $user ? array_merge($user->toArray(), [
                    'is_authorized_officer' => $user->isAuthorizedOfficer(),
                    'is_pengurus_inti' => $user->isPengurusInti(),
                    'is_sekretaris' => $user->isSekretaris(),
                    'is_bendahara' => $user->isBendahara(),
                    'is_verified' => (bool) $user->is_verified,
                    'is_verified_by_admin' => $user->isVerifiedByAdmin(),
                    'jabatan' => $user->anggotaProfile?->jabatan,
                    'divisi' => $user->anggotaProfile?->divisi,
                    'jurusan' => $user->anggotaProfile?->jurusan,
                    'needs_onboarding' => $user->anggotaProfile !== null && ! (bool) $user->anggotaProfile->onboarding_completed,
                ]) : null,
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'warning' => fn () => $request->session()->get('warning'),
            ],
        ];
    }
}
