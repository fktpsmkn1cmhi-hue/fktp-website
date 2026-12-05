<?php

use App\Http\Controllers\Anggota\AnggotaDashboardController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'role:admin,pengurus,anggota'])->prefix('anggota')->name('anggota.')->group(function () {
    Route::get('/dashboard', [AnggotaDashboardController::class, 'index'])->name('dashboard');
});
