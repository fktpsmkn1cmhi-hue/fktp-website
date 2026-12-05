<?php

namespace App\Policies;

use App\Models\Portofolio;
use App\Models\User;

class PortofolioPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isVerifiedByAdmin();
    }

    public function view(User $user, Portofolio $portofolio): bool
    {
        return $user->id === $portofolio->user_id || $user->isVerifiedByAdmin();
    }

    public function createFor(User $user, User $profileOwner): bool
    {
        return $user->id === $profileOwner->id || $user->isAdmin();
    }

    public function update(User $user, Portofolio $portofolio): bool
    {
        return $user->id === $portofolio->user_id || $user->isAdmin();
    }

    public function delete(User $user, Portofolio $portofolio): bool
    {
        return $user->id === $portofolio->user_id || $user->isAdmin();
    }
}
