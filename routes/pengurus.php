<?php

use App\Http\Controllers\Pengurus\PengurusDashboardController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'role:admin,pengurus'])->prefix('pengurus')->name('pengurus.')->group(function () {
    Route::get('/dashboard', [PengurusDashboardController::class, 'index'])->name('dashboard');
});
