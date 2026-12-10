<?php

use App\Http\Controllers\Dashboard\AnggotaDashboardController;
use App\Http\Controllers\Dashboard\BeritaDashboardController;
use App\Http\Controllers\Dashboard\DokumentasiDashboardController;
use App\Http\Controllers\Dashboard\KeuanganDashboardController;
use App\Http\Controllers\Dashboard\KredensialMemberController;
use App\Http\Controllers\Dashboard\KumpulRutinDashboardController;
use App\Http\Controllers\Dashboard\LaporanDashboardController;
use App\Http\Controllers\Dashboard\MateriDashboardController;
use App\Http\Controllers\Dashboard\NotifikasiController;
use App\Http\Controllers\Dashboard\NotulensiDashboardController;
use App\Http\Controllers\Dashboard\PengurusDashboardController;
use App\Http\Controllers\Dashboard\TanyaAgenDashboardController;
use App\Http\Controllers\Dashboard\TongSampahDashboardController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'role:admin,pengurus,mentor,anggota'])->prefix('dashboard')->name('dashboard.')->group(function () {
    // Tanya Agen AI Interaktif
    Route::get('/tanya-agen', [TanyaAgenDashboardController::class, 'index'])->name('tanya-agen');

    // Notifikasi Sistem
    Route::get('/notifications', [NotifikasiController::class, 'index'])->name('notifications.index');
    Route::post('/notifications/mark-all-read', [NotifikasiController::class, 'markAllRead'])->name('notifications.mark-all-read');
    Route::post('/notifications/{notifikasi}/read', [NotifikasiController::class, 'markAsRead'])->name('notifications.mark-as-read');

    // Tong Sampah Terpusat
    Route::get('/tong-sampah', [TongSampahDashboardController::class, 'index'])->name('tong-sampah');
    Route::post('/tong-sampah/{modul}/{id}/restore', [TongSampahDashboardController::class, 'restore'])->name('tong-sampah.restore');
    Route::delete('/tong-sampah/{modul}/{id}/force', [TongSampahDashboardController::class, 'forceDelete'])->name('tong-sampah.force-delete');
    Route::post('/tong-sampah/empty', [TongSampahDashboardController::class, 'emptyTrash'])->name('tong-sampah.empty');

    // Laporan (Perpustakaan Template & Laporan Terisi - dikelola Sekretaris)
    Route::get('/laporan', [LaporanDashboardController::class, 'index'])->name('laporan');
    Route::post('/laporan', [LaporanDashboardController::class, 'store'])->name('laporan.store');
    Route::post('/laporan/template', [LaporanDashboardController::class, 'storeTemplate'])->name('laporan.template.store');
    Route::post('/laporan/template/{template}/versi', [LaporanDashboardController::class, 'storeTemplateVersion'])->name('laporan.template.versi.store');
    Route::post('/laporan/template/{template}/versi/{versi}/aktifkan', [LaporanDashboardController::class, 'activateTemplateVersion'])->name('laporan.template.versi.activate');
    Route::delete('/laporan/template/{template}', [LaporanDashboardController::class, 'destroyTemplate'])->name('laporan.template.destroy');
    Route::get('/laporan/template/{template}/download', [LaporanDashboardController::class, 'downloadActiveTemplate'])->name('laporan.template.download');
    Route::get('/laporan/template/versi/{versi}/download', [LaporanDashboardController::class, 'downloadTemplateVersion'])->name('laporan.template.versi.download');
    Route::get('/laporan/{laporan}/download', [LaporanDashboardController::class, 'downloadLaporan'])->name('laporan.download');
    Route::post('/laporan/{laporan}', [LaporanDashboardController::class, 'update'])->name('laporan.update');
    Route::delete('/laporan/{laporan}', [LaporanDashboardController::class, 'destroy'])->name('laporan.destroy');
    Route::post('/laporan/{id}/restore', [LaporanDashboardController::class, 'restore'])->name('laporan.restore');
    Route::delete('/laporan/{id}/force', [LaporanDashboardController::class, 'forceDelete'])->name('laporan.force-delete');
    Route::get('/laporan-export-pdf', [LaporanDashboardController::class, 'exportPdf'])->name('laporan.export-pdf');

    // Materi & Draft (Modul Praktikum, Materi Kumpul Rutin, Desain PDH)
    Route::get('/materi', [MateriDashboardController::class, 'index'])->name('materi');
    Route::post('/materi', [MateriDashboardController::class, 'store'])->name('materi.store');
    Route::get('/materi-export', [MateriDashboardController::class, 'export'])->name('materi.export');
    Route::get('/materi/{materi}/download', [MateriDashboardController::class, 'download'])->name('materi.download');
    Route::post('/materi/{materi}', [MateriDashboardController::class, 'update'])->name('materi.update');
    Route::delete('/materi/{materi}', [MateriDashboardController::class, 'destroy'])->name('materi.destroy');
    Route::post('/materi/{id}/restore', [MateriDashboardController::class, 'restore'])->name('materi.restore');
    Route::delete('/materi/{id}/force', [MateriDashboardController::class, 'forceDelete'])->name('materi.force-delete');

    // Dokumentasi Internal (Foto & Video)
    Route::get('/dokumentasi', [DokumentasiDashboardController::class, 'index'])->name('dokumentasi');
    Route::post('/dokumentasi', [DokumentasiDashboardController::class, 'store'])->name('dokumentasi.store');
    Route::get('/dokumentasi/{dokumentasi}/download', [DokumentasiDashboardController::class, 'download'])->name('dokumentasi.download');
    Route::post('/dokumentasi/{dokumentasi}', [DokumentasiDashboardController::class, 'update'])->name('dokumentasi.update');
    Route::delete('/dokumentasi/{dokumentasi}', [DokumentasiDashboardController::class, 'destroy'])->name('dokumentasi.destroy');
    Route::post('/dokumentasi/{id}/restore', [DokumentasiDashboardController::class, 'restore'])->name('dokumentasi.restore');
    Route::delete('/dokumentasi/{id}/force', [DokumentasiDashboardController::class, 'forceDelete'])->name('dokumentasi.force-delete');

    // Direktori Anggota
    Route::get('/anggota', [AnggotaDashboardController::class, 'index'])->name('anggota');
    Route::post('/anggota', [AnggotaDashboardController::class, 'store'])->name('anggota.store');
    Route::post('/anggota/{user}', [AnggotaDashboardController::class, 'update'])->name('anggota.update');
    Route::delete('/anggota/{user}', [AnggotaDashboardController::class, 'destroy'])->name('anggota.destroy');
    Route::post('/anggota/{id}/restore', [AnggotaDashboardController::class, 'restore'])->name('anggota.restore');
    Route::delete('/anggota/{id}/force', [AnggotaDashboardController::class, 'forceDelete'])->name('anggota.force-delete');
    Route::get('/anggota-template', [AnggotaDashboardController::class, 'template'])->name('anggota.template');
    Route::post('/anggota-import', [AnggotaDashboardController::class, 'import'])->name('anggota.import');
    Route::get('/anggota-export-excel', [AnggotaDashboardController::class, 'exportExcel'])->name('anggota.export-excel');
    Route::get('/anggota-export-pdf', [AnggotaDashboardController::class, 'exportPdf'])->name('anggota.export-pdf');

    // Manajemen Pengurus Organisasi (Media, Acara, Pendidikan, Humas, Inti)
    Route::get('/pengurus', [PengurusDashboardController::class, 'index'])->name('pengurus');
    Route::post('/pengurus', [PengurusDashboardController::class, 'store'])->name('pengurus.store');
    Route::post('/pengurus/{user}/status', [PengurusDashboardController::class, 'updateStatus'])->name('pengurus.status');
    Route::post('/pengurus/{user}', [PengurusDashboardController::class, 'update'])->name('pengurus.update');
    Route::delete('/pengurus/{user}', [PengurusDashboardController::class, 'destroy'])->name('pengurus.destroy');
    Route::post('/pengurus/{id}/restore', [PengurusDashboardController::class, 'restore'])->name('pengurus.restore');
    Route::delete('/pengurus/{id}/force', [PengurusDashboardController::class, 'forceDelete'])->name('pengurus.force-delete');
    Route::get('/pengurus-template', [PengurusDashboardController::class, 'template'])->name('pengurus.template');
    Route::post('/pengurus-import', [PengurusDashboardController::class, 'import'])->name('pengurus.import');
    Route::get('/pengurus-export-excel', [PengurusDashboardController::class, 'exportExcel'])->name('pengurus.export-excel');
    Route::get('/pengurus-export-pdf', [PengurusDashboardController::class, 'exportPdf'])->name('pengurus.export-pdf');

    // Kumpul Rutin & Jadwal Pertemuan
    Route::get('/kumpul-rutin', [KumpulRutinDashboardController::class, 'index'])->name('kumpul-rutin');
    Route::post('/kumpul-rutin', [KumpulRutinDashboardController::class, 'store'])->name('kumpul-rutin.store');
    Route::post('/kumpul-rutin/{kegiatan}', [KumpulRutinDashboardController::class, 'update'])->name('kumpul-rutin.update');
    Route::delete('/kumpul-rutin/{kegiatan}', [KumpulRutinDashboardController::class, 'destroy'])->name('kumpul-rutin.destroy');
    Route::post('/kumpul-rutin/{id}/restore', [KumpulRutinDashboardController::class, 'restore'])->name('kumpul-rutin.restore');
    Route::delete('/kumpul-rutin/{id}/force', [KumpulRutinDashboardController::class, 'forceDelete'])->name('kumpul-rutin.force-delete');

    // Notulensi Rapat (dikelola Sekretaris, dibaca semua Pengurus & Pembina)
    Route::get('/notulensi', [NotulensiDashboardController::class, 'index'])->name('notulensi');
    Route::post('/notulensi/autosave', [NotulensiDashboardController::class, 'autosave'])->name('notulensi.autosave');
    Route::post('/notulensi', [NotulensiDashboardController::class, 'store'])->name('notulensi.store');
    Route::post('/notulensi/{notulensi}/komentar', [NotulensiDashboardController::class, 'storeKomentar'])->name('notulensi.komentar');
    Route::get('/notulensi/{notulensi}/lampiran', [NotulensiDashboardController::class, 'downloadLampiran'])->name('notulensi.lampiran');
    Route::get('/notulensi/{notulensi}/pdf', [NotulensiDashboardController::class, 'exportPdf'])->name('notulensi.pdf');
    Route::post('/notulensi/{notulensi}', [NotulensiDashboardController::class, 'update'])->name('notulensi.update');
    Route::delete('/notulensi/{notulensi}', [NotulensiDashboardController::class, 'destroy'])->name('notulensi.destroy');
    Route::post('/notulensi/{id}/restore', [NotulensiDashboardController::class, 'restore'])->name('notulensi.restore');
    Route::delete('/notulensi/{id}/force', [NotulensiDashboardController::class, 'forceDelete'])->name('notulensi.force-delete');

    // Keuangan & Kas Anggota (dikelola Bendahara, ringkasan Pengurus/Pembina, kas pribadi Anggota)
    Route::get('/keuangan', [KeuanganDashboardController::class, 'index'])->name('keuangan');
    Route::post('/keuangan/pengaturan', [KeuanganDashboardController::class, 'updateSettings'])->name('keuangan.pengaturan');
    Route::post('/keuangan/kas/simpan-massal', [KeuanganDashboardController::class, 'bulkSaveKas'])->name('keuangan.kas.bulk');
    Route::post('/keuangan/kas/bayar-dimuka', [KeuanganDashboardController::class, 'bayarDiMuka'])->name('keuangan.kas.advance');
    Route::post('/keuangan/kas/batalkan/{riwayat}', [KeuanganDashboardController::class, 'undoRiwayat'])->name('keuangan.kas.undo');
    Route::get('/keuangan/kas/template-csv', [KeuanganDashboardController::class, 'downloadCsvTemplate'])->name('keuangan.kas.template-csv');
    Route::get('/keuangan/kas/export-excel', [KeuanganDashboardController::class, 'exportExcel'])->name('keuangan.kas.export-excel');
    Route::get('/keuangan/kas/export-pdf', [KeuanganDashboardController::class, 'exportPdf'])->name('keuangan.kas.export-pdf');
    Route::post('/keuangan/libur', [KeuanganDashboardController::class, 'storeLibur'])->name('keuangan.libur.store');
    Route::post('/keuangan/libur/{libur}', [KeuanganDashboardController::class, 'updateLibur'])->name('keuangan.libur.update');
    Route::delete('/keuangan/libur/{libur}', [KeuanganDashboardController::class, 'destroyLibur'])->name('keuangan.libur.destroy');
    Route::post('/keuangan/pemasukan', [KeuanganDashboardController::class, 'storePemasukan'])->name('keuangan.pemasukan.store');
    Route::get('/keuangan/pemasukan/{pemasukan}/bukti', [KeuanganDashboardController::class, 'downloadBukti'])->name('keuangan.pemasukan.bukti');
    Route::post('/keuangan/pemasukan/{pemasukan}', [KeuanganDashboardController::class, 'updatePemasukan'])->name('keuangan.pemasukan.update');
    Route::delete('/keuangan/pemasukan/{pemasukan}', [KeuanganDashboardController::class, 'destroyPemasukan'])->name('keuangan.pemasukan.destroy');
    Route::post('/keuangan/pengeluaran', [KeuanganDashboardController::class, 'storePengeluaran'])->name('keuangan.pengeluaran.store');
    Route::get('/keuangan/pengeluaran/{pengeluaran}/bukti', [KeuanganDashboardController::class, 'downloadBuktiPengeluaran'])->name('keuangan.pengeluaran.bukti');
    Route::post('/keuangan/pengeluaran/{pengeluaran}', [KeuanganDashboardController::class, 'updatePengeluaran'])->name('keuangan.pengeluaran.update');
    Route::delete('/keuangan/pengeluaran/{pengeluaran}', [KeuanganDashboardController::class, 'destroyPengeluaran'])->name('keuangan.pengeluaran.destroy');

    // Kredensial Akun Member Baru & Konfirmasi Otomatis (Pengurus Berwenang)
    Route::get('/kredensial', [KredensialMemberController::class, 'index'])->name('kredensial');
    Route::post('/kredensial', [KredensialMemberController::class, 'store'])->name('kredensial.store');
    Route::post('/kredensial/{pendaftaran}', [KredensialMemberController::class, 'update'])->name('kredensial.update');
    Route::delete('/kredensial/{pendaftaran}', [KredensialMemberController::class, 'destroy'])->name('kredensial.destroy');
    Route::delete('/kredensial/user/{user}', [KredensialMemberController::class, 'destroyUser'])->name('kredensial.destroy-user');
    Route::post('/kredensial/{id}/restore', [KredensialMemberController::class, 'restore'])->name('kredensial.restore');
    Route::delete('/kredensial/{id}/force', [KredensialMemberController::class, 'forceDelete'])->name('kredensial.force-delete');
    Route::post('/kredensial/{pendaftaran}/konfirmasi', [KredensialMemberController::class, 'konfirmasi'])->name('kredensial.konfirmasi');
    Route::get('/kredensial/export-excel', [KredensialMemberController::class, 'exportExcel'])->name('kredensial.export-excel');
    Route::get('/kredensial/export-pdf', [KredensialMemberController::class, 'exportPdf'])->name('kredensial.export-pdf');

    // Pengumuman Internal (Sesuai target audiens role: anggota, pengurus, mentor, admin)
    Route::get('/pengumuman', [BeritaDashboardController::class, 'pengumumanInternal'])->name('pengumuman');

    // Berita & Pengumuman (Publikasi, Draft, Edit & Import Berita)
    Route::get('/berita', [BeritaDashboardController::class, 'index'])->name('berita');
    Route::post('/berita', [BeritaDashboardController::class, 'store'])->name('berita.store');
    Route::post('/berita/{berita}/publish', [BeritaDashboardController::class, 'togglePublish'])->name('berita.publish');
    Route::post('/berita/{berita}', [BeritaDashboardController::class, 'update'])->name('berita.update');
    Route::delete('/berita/{berita}', [BeritaDashboardController::class, 'destroy'])->name('berita.destroy');
    Route::post('/berita/{id}/restore', [BeritaDashboardController::class, 'restore'])->name('berita.restore');
    Route::delete('/berita/{id}/force', [BeritaDashboardController::class, 'forceDelete'])->name('berita.force-delete');
    Route::post('/berita-import', [BeritaDashboardController::class, 'importCsv'])->name('berita.import');
    Route::get('/berita-template-docx', [BeritaDashboardController::class, 'templateDocx'])->name('berita.template-docx');
    Route::get('/berita-template-csv', [BeritaDashboardController::class, 'templateCsv'])->name('berita.template-csv');
    Route::get('/berita-export', [BeritaDashboardController::class, 'exportCsv'])->name('berita.export');
    Route::get('/berita-export-docx', [BeritaDashboardController::class, 'exportDocx'])->name('berita.export-docx');
    Route::get('/berita-export-pdf', [BeritaDashboardController::class, 'exportPdf'])->name('berita.export-pdf');
});
