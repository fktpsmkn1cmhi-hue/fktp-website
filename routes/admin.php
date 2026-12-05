<?php

use App\Http\Controllers\Admin\AdminDashboardController;
use App\Http\Controllers\Admin\AdminMentorController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'role:admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/dashboard', [AdminDashboardController::class, 'index'])->name('dashboard');
    Route::post('/pendaftaran/{pendaftaran}/konfirmasi', [AdminDashboardController::class, 'konfirmasiPendaftaran'])->name('pendaftaran.konfirmasi');

    // Verifikasi & Cabut Verifikasi Akun (Akses Portofolio)
    Route::post('/users/{user}/verify', [AdminDashboardController::class, 'verifyUser'])->name('users.verify');
    Route::post('/users/{user}/unverify', [AdminDashboardController::class, 'unverifyUser'])->name('users.unverify');

    // Persetujuan Pengajuan Perubahan Profil / Keahlian / Portofolio
    Route::post('/pengajuan-perubahan/{changeRequest}/approve', [AdminDashboardController::class, 'approveChangeRequest'])->name('change-requests.approve');
    Route::post('/pengajuan-perubahan/{changeRequest}/reject', [AdminDashboardController::class, 'rejectChangeRequest'])->name('change-requests.reject');

    // CRUD Master Angkatan (FKTP, Sekolah, Tahun)
    Route::post('/angkatan', [AdminDashboardController::class, 'storeAngkatan'])->name('angkatan.store');
    Route::post('/angkatan/{angkatan}', [AdminDashboardController::class, 'updateAngkatan'])->name('angkatan.update');
    Route::delete('/angkatan/{angkatan}', [AdminDashboardController::class, 'destroyAngkatan'])->name('angkatan.destroy');

    // CRUD Master Jurusan (Kode, Nama, Lama Studi 3/4 Tahun)
    Route::post('/jurusan', [AdminDashboardController::class, 'storeJurusan'])->name('jurusan.store');
    Route::post('/jurusan/{jurusan}', [AdminDashboardController::class, 'updateJurusan'])->name('jurusan.update');
    Route::delete('/jurusan/{jurusan}', [AdminDashboardController::class, 'destroyJurusan'])->name('jurusan.destroy');

    // Kelola Mentor
    Route::get('/mentor', [AdminMentorController::class, 'index'])->name('mentor.index');
    Route::post('/mentor', [AdminMentorController::class, 'store'])->name('mentor.store');
    Route::post('/mentor/{mentor}', [AdminMentorController::class, 'update'])->name('mentor.update');
    Route::delete('/mentor/{mentor}', [AdminMentorController::class, 'destroy'])->name('mentor.destroy');
    Route::post('/mentor/{id}/restore', [AdminMentorController::class, 'restore'])->name('mentor.restore');
    Route::delete('/mentor/{id}/force', [AdminMentorController::class, 'forceDelete'])->name('mentor.force-delete');
});
