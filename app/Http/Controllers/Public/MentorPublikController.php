<?php

namespace App\Http\Controllers\Public;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Models\User;
use Inertia\Inertia;
use Inertia\Response;

class MentorPublikController extends Controller
{
    public function index(): Response
    {
        $mentors = User::query()
            ->where('role', Role::Mentor->value)
            ->with('anggotaProfile')
            ->orderBy('name')
            ->get()
            ->map(function (User $u): array {
                $profile = $u->anggotaProfile;

                return [
                    'id' => $u->id,
                    'name' => $u->name ?: '-',
                    'avatar_url' => $u->avatar_url,
                    'jabatan' => $profile?->jabatan ?: 'Mentor & Pembina',
                    'bio' => $profile?->bio ?: '',
                    'keahlian_list' => $profile?->keahlian_list ?? [],
                ];
            })
            ->values();

        return Inertia::render('Public/Mentor/Index', [
            'mentors' => $mentors,
        ]);
    }
}
