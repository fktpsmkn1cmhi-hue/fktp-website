<?php

use App\Http\Controllers\Api\AbsensiKegiatanController;
use App\Http\Controllers\Api\Agen\AgenChatController;
use App\Http\Controllers\Api\Agen\AgenDeskripsiKegiatanController;
use App\Http\Controllers\Api\Agen\AgenDrafPesanPasifController;
use App\Http\Controllers\Api\Agen\AgenJatahController;
use App\Http\Controllers\Api\Agen\AgenKuisMateriController;
use App\Http\Controllers\Api\Agen\AgenRekapKegiatanController;
use App\Http\Controllers\Api\Agen\AgenRekomendasiController;
use App\Http\Controllers\Api\Agen\AgenStatusAnggotaController;
use App\Http\Controllers\Api\Agen\AgenTanyaMateriController;
use App\Http\Controllers\Api\MateriDocxController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
| Digunakan oleh dashboard web (React) dan aplikasi mobile (Flutter).
| Mendukung autentikasi Sanctum token maupun session web yang sah.
*/

Route::middleware(['auth:sanctum,web'])->group(function () {
    // Absensi Kegiatan
    Route::post('/kegiatan/{kegiatan}/absensi', [AbsensiKegiatanController::class, 'absenMandiri'])->name('api.kegiatan.absensi.mandiri');
    Route::post('/kegiatan/{kegiatan}/absensi/diwakilkan', [AbsensiKegiatanController::class, 'absenDiwakilkan'])->name('api.kegiatan.absensi.diwakilkan');
    Route::get('/kegiatan/{kegiatan}/absensi', [AbsensiKegiatanController::class, 'index'])->name('api.kegiatan.absensi.index');

    Route::get('/absensi/saya', [AbsensiKegiatanController::class, 'saya'])->name('api.absensi.saya');
    Route::get('/absensi/{absensi}/foto', [AbsensiKegiatanController::class, 'foto'])->name('api.absensi.foto');
    Route::patch('/absensi/{absensi}', [AbsensiKegiatanController::class, 'update'])->name('api.absensi.update');
    Route::delete('/absensi/{absensi}', [AbsensiKegiatanController::class, 'destroy'])->name('api.absensi.destroy');

    // Materi Kegiatan & Ekstraksi DOCX
    Route::post('/materi/upload', [MateriDocxController::class, 'upload'])->name('api.materi.upload');
    Route::get('/materi', [MateriDocxController::class, 'index'])->name('api.materi.index');
    Route::get('/materi/{materi}', [MateriDocxController::class, 'show'])->name('api.materi.show');
    Route::get('/materi/{materi}/status-ekstraksi', [MateriDocxController::class, 'statusEkstraksi'])->name('api.materi.status-ekstraksi');

    // Fitur Agen AI (Gemini)
    Route::get('/agen/jatah-saya', [AgenJatahController::class, 'index'])->name('api.agen.jatah-saya');
    Route::post('/agen/deskripsi-kegiatan', [AgenDeskripsiKegiatanController::class, 'store'])->name('api.agen.deskripsi-kegiatan');
    Route::get('/agen/rekap-kegiatan/{kegiatan}', [AgenRekapKegiatanController::class, 'show'])->name('api.agen.rekap-kegiatan');
    Route::get('/agen/rekomendasi-kegiatan', [AgenRekomendasiController::class, 'kegiatan'])->name('api.agen.rekomendasi-kegiatan');
    Route::get('/agen/rekomendasi-materi', [AgenRekomendasiController::class, 'materi'])->name('api.agen.rekomendasi-materi');
    Route::get('/agen/status-anggota', [AgenStatusAnggotaController::class, 'index'])->name('api.agen.status-anggota');
    Route::post('/agen/draf-pesan-pasif', [AgenDrafPesanPasifController::class, 'store'])->name('api.agen.draf-pesan-pasif');
    Route::post('/agen/tanya-materi', [AgenTanyaMateriController::class, 'ask'])->name('api.agen.tanya-materi');
    Route::post('/agen/kuis-materi', [AgenKuisMateriController::class, 'generate'])->name('api.agen.kuis-materi');
    Route::post('/agen/chat', [AgenChatController::class, 'sendMessage'])->name('api.agen.chat');
    Route::get('/agen/chat/riwayat', [AgenChatController::class, 'getHistory'])->name('api.agen.chat.riwayat');
    Route::delete('/agen/chat/riwayat', [AgenChatController::class, 'clearHistory'])->name('api.agen.chat.clear');
});
