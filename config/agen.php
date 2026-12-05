<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Batas Jatah Harian Pemakaian Fitur Agen AI per Pengguna
    |--------------------------------------------------------------------------
    |
    | Konfigurasi jumlah pemakaian maksimal per fitur per hari untuk setiap
    | pengguna (kecuali Admin yang memiliki akses tanpa batas).
    |
    */

    'limits' => [
        'deskripsi_kegiatan' => (int) env('AGEN_LIMIT_DESKRIPSI', 5),
        'rekap_kegiatan' => (int) env('AGEN_LIMIT_REKAP', 5),
        'rekomendasi' => (int) env('AGEN_LIMIT_REKOMENDASI', 5),
        'status_anggota' => (int) env('AGEN_LIMIT_STATUS_ANGGOTA', 5),
        'draf_pesan' => (int) env('AGEN_LIMIT_DRAF_PESAN', 10),
        'tanya_jawab_materi' => (int) env('AGEN_LIMIT_TANYA_MATERI', 15),
        'kuis' => (int) env('AGEN_LIMIT_KUIS', 5),
        'chat' => (int) env('AGEN_LIMIT_CHAT', 15),
    ],

    /*
    |--------------------------------------------------------------------------
    | Label Human-Readable Jenis Fitur (Bahasa Indonesia)
    |--------------------------------------------------------------------------
    */
    'feature_labels' => [
        'deskripsi_kegiatan' => 'Bantu Deskripsi Kegiatan',
        'rekap_kegiatan' => 'Rekap Kegiatan',
        'rekomendasi' => 'Rekomendasi Kegiatan & Materi',
        'status_anggota' => 'Analisis Status Anggota',
        'draf_pesan' => 'Draf Pesan Anggota Pasif',
        'tanya_jawab_materi' => 'Tanya Jawab Materi',
        'kuis' => 'Bikin Kuis Materi',
        'chat' => 'Tanya Agen (Chat)',
    ],

];
