<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $tables = [
            'laporan_kegiatan',
            'materi_kegiatan',
            'dokumentasi_kegiatan',
            'berita',
            'users',
            'pendaftaran_calon_anggota',
            'kegiatan',
            'notulensi_rapat',
        ];

        foreach ($tables as $table) {
            if (Schema::hasTable($table) && ! Schema::hasColumn($table, 'deleted_at')) {
                Schema::table($table, function (Blueprint $table) {
                    $table->softDeletes();
                });
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $tables = [
            'laporan_kegiatan',
            'materi_kegiatan',
            'dokumentasi_kegiatan',
            'berita',
            'users',
            'pendaftaran_calon_anggota',
            'kegiatan',
            'notulensi_rapat',
        ];

        foreach ($tables as $table) {
            if (Schema::hasTable($table) && Schema::hasColumn($table, 'deleted_at')) {
                Schema::table($table, function (Blueprint $table) {
                    $table->dropSoftDeletes();
                });
            }
        }
    }
};
