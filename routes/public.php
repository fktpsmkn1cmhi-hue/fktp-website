<?php

use App\Http\Controllers\Public\AnggotaKatalogController;
use App\Http\Controllers\Public\BeritaController;
use App\Http\Controllers\Public\HomeController;
use App\Http\Controllers\Public\KegiatanPublikController;
use App\Http\Controllers\Public\KontakController;
use App\Http\Controllers\Public\MentorPublikController;
use App\Http\Controllers\Public\PendaftaranAnggotaController;
use App\Http\Controllers\Public\ProfilAnggotaController;
use App\Http\Controllers\Public\PublicSearchController;
use App\Http\Controllers\Public\TentangController;
use App\Http\Middleware\RequireLoginForProfile;
use Illuminate\Support\Facades\Route;

Route::get('/', [HomeController::class, 'index'])->name('home');

// Modul Berita Publik
Route::get('/berita', [BeritaController::class, 'index'])->name('berita.index');
Route::get('/berita/{slug}', [BeritaController::class, 'show'])->name('berita.show');
Route::post('/berita/{slug}/komentar', [BeritaController::class, 'storeKomentar'])->name('berita.komentar');

// Modul Kegiatan Publik
Route::prefix('kegiatan')->name('kegiatan.')->group(function () {
    Route::get('/', [KegiatanPublikController::class, 'index'])->name('index');
    Route::get('/kumpul-rutin', [KegiatanPublikController::class, 'kumpulRutin'])->name('kumpul-rutin');
    Route::get('/event-khusus', [KegiatanPublikController::class, 'eventKhusus'])->name('event-khusus');
    Route::get('/dokumentasi', [KegiatanPublikController::class, 'dokumentasi'])->name('dokumentasi');
});

// Pendaftaran Anggota Baru (Halaman publik, kirim data wajib login)
Route::get('/pendaftaran', [PendaftaranAnggotaController::class, 'create'])->name('pendaftaran.index');
Route::post('/pendaftaran', [PendaftaranAnggotaController::class, 'store'])->middleware('auth')->name('pendaftaran.store');

// Halaman Statis Publik (Kirim pesan kontak wajib login)
Route::get('/tentang', [TentangController::class, 'index'])->name('tentang');
Route::get('/anggota', [AnggotaKatalogController::class, 'index'])->name('anggota.katalog');
Route::get('/mentor', [MentorPublikController::class, 'index'])->name('mentor.publik');
Route::get('/kontak', [KontakController::class, 'index'])->name('kontak');
Route::post('/kontak', [KontakController::class, 'store'])->middleware('auth')->name('kontak.store');
Route::get('/api/pencarian-cepat', PublicSearchController::class)->name('pencarian.cepat');

Route::middleware('auth')->group(function () {
    Route::post('/onboarding/lengkapi', [ProfilAnggotaController::class, 'completeOnboarding'])->name('onboarding.complete');
    Route::post('/verifikasi/ajukan', [ProfilAnggotaController::class, 'requestVerification'])->name('verifikasi.request');
    Route::post('/profil/{user}/update', [ProfilAnggotaController::class, 'updateProfile'])->name('profil.update-public');
    Route::post('/profil/{user}/portofolio', [ProfilAnggotaController::class, 'storePortofolio'])->name('profil.portofolio.store');
    Route::post('/portofolio/{portofolio}/update', [ProfilAnggotaController::class, 'updatePortofolio'])->name('portofolio.update');
    Route::delete('/portofolio/{portofolio}', [ProfilAnggotaController::class, 'destroyPortofolio'])->name('portofolio.destroy');
});

// Akses Profil & Portofolio: Wajib Login (akun apa pun yang login boleh melihat, tanpa verifikasi admin)
Route::middleware([RequireLoginForProfile::class])->group(function () {
    Route::get('/profil/{user}', [ProfilAnggotaController::class, 'show'])->name('profil.show');
    Route::get('/profil/{user}/portofolio', [ProfilAnggotaController::class, 'portofolio'])->name('profil.portofolio');
    Route::get('/profil/{user}/kontak-email', [ProfilAnggotaController::class, 'kontakEmail'])
        ->middleware('throttle:20,1')
        ->name('profil.kontak-email');
    Route::get('/portofolio/{portofolio}/halaman/{page}', [ProfilAnggotaController::class, 'serveWatermarkedPage'])
        ->whereNumber('page')
        ->name('portofolio.page');
    Route::get('/portofolio/{portofolio}/sampul', [ProfilAnggotaController::class, 'serveWatermarkedCover'])
        ->name('portofolio.cover-wm');
});
