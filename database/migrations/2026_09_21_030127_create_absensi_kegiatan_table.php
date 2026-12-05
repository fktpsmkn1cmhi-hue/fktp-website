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
        Schema::create('absensi_kegiatan', function (Blueprint $table) {
            $table->id();
            $table->foreignId('kegiatan_id')->constrained('kegiatan')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('status'); // hadir, izin, sakit, alpa
            $table->string('metode'); // mandiri, diwakilkan
            $table->foreignId('dicatat_oleh')->nullable()->constrained('users')->nullOnDelete();
            $table->text('alasan_diwakilkan')->nullable();
            $table->text('catatan')->nullable();
            $table->string('foto_bukti_path')->nullable();
            $table->timestamp('waktu_absen');
            $table->timestamps();

            $table->unique(['kegiatan_id', 'user_id']);
            $table->index(['kegiatan_id', 'status']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('absensi_kegiatan');
    }
};
