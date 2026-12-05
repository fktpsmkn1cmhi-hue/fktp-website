<?php

use App\Http\Controllers\Mentor\MentorDashboardController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'role:admin,mentor'])->prefix('mentor')->name('mentor.')->group(function () {
    Route::get('/dashboard', [MentorDashboardController::class, 'index'])->name('dashboard');
    Route::post('/profil', [MentorDashboardController::class, 'updateProfile'])->name('profil.update');
});
