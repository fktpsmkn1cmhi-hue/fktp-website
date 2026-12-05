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
        Schema::table('materi_kegiatan', function (Blueprint $table) {
            $table->string('file_path')->nullable()->after('file_url');
            $table->string('status_ekstraksi')->default('belum')->after('status'); // belum, proses, selesai, gagal
            $table->text('pesan_error_ekstraksi')->nullable()->after('status_ekstraksi');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('materi_kegiatan', function (Blueprint $table) {
            $table->dropColumn(['file_path', 'status_ekstraksi', 'pesan_error_ekstraksi']);
        });
    }
};
