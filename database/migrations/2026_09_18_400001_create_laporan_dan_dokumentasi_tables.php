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
        Schema::create('laporan_kegiatan', function (Blueprint $table) {
            $table->id();
            $table->foreignId('kegiatan_id')->constrained('kegiatan')->cascadeOnDelete();
            $table->foreignId('mentor_id')->constrained('users')->cascadeOnDelete();
            $table->text('ringkasan_pelaksanaan');
            $table->text('kendala')->nullable();
            $table->text('rekomendasi')->nullable();
            $table->unsignedInteger('total_hadir')->default(0);
            $table->text('file_laporan_url')->nullable();
            $table->timestamps();
        });

        Schema::create('dokumentasi_kegiatan', function (Blueprint $table) {
            $table->id();
            $table->foreignId('kegiatan_id')->constrained('kegiatan')->cascadeOnDelete();
            $table->foreignId('uploader_id')->constrained('users')->cascadeOnDelete();
            $table->string('judul');
            $table->text('file_path');
            $table->string('tipe')->default('foto'); // foto, video, dokumen
            $table->text('caption')->nullable();
            $table->boolean('is_public')->default(true);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('dokumentasi_kegiatan');
        Schema::dropIfExists('laporan_kegiatan');
    }
};
