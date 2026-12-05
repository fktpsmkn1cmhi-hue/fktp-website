<?php

use App\Http\Controllers\Admin\AiPlaygroundController;
use App\Http\Controllers\ProfileController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Redirect dashboard utama sesuai peran pengguna
Route::get('/dashboard', function (Request $request) {
    $user = $request->user();
    $role = is_string($user->role) ? $user->role : $user->role->value;

    return match ($role) {
        'admin' => redirect()->route('admin.dashboard'),
        'pengurus' => redirect()->route('pengurus.dashboard'),
        'mentor' => redirect()->route('mentor.dashboard'),
        'anggota' => redirect()->route('anggota.dashboard'),
        default => redirect()->route('home'),
    };
})->middleware(['auth', 'verified'])->name('dashboard');

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

// AI Playground Khusus Internal Admin
Route::middleware(['auth', 'role:admin'])->group(function () {
    Route::get('/internal/ai-playground', [AiPlaygroundController::class, 'index'])->name('internal.ai-playground.index');
    Route::post('/internal/ai-playground', [AiPlaygroundController::class, 'store'])->name('internal.ai-playground.store');
    Route::delete('/internal/ai-playground/history', [AiPlaygroundController::class, 'clearHistory'])->name('internal.ai-playground.clear-history');
});

// Modul Rute Terpisah Berdasarkan Peran, Dashboard Internal & Publik
require __DIR__.'/public.php';
require __DIR__.'/dashboard.php';
require __DIR__.'/admin.php';
require __DIR__.'/pengurus.php';
require __DIR__.'/mentor.php';
require __DIR__.'/anggota.php';
require __DIR__.'/auth.php';
