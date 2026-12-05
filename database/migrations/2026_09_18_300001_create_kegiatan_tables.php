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
        Schema::create('kategori_kegiatan', function (Blueprint $table) {
            $table->id();
            $table->string('nama');
            $table->string('slug')->unique(); // kumpul-rutin, event-khusus, jadwal-kegiatan, perencanaan-kegiatan, dokumentasi-kegiatan
            $table->text('deskripsi')->nullable();
            $table->timestamps();
        });

        Schema::create('kegiatan', function (Blueprint $table) {
            $table->id();
            $table->foreignId('kategori_id')->constrained('kategori_kegiatan')->cascadeOnDelete();
            $table->foreignId('mentor_id')->nullable()->constrained('users')->nullOnDelete(); // Mentor penanggung jawab
            $table->string('nama_kegiatan');
            $table->string('slug')->unique();
            $table->text('deskripsi');
            $table->text('tujuan')->nullable();
            $table->string('lokasi');
            $table->string('tipe_lokasi')->default('offline'); // offline, online, hybrid
            $table->string('tautan_online')->nullable();
            $table->date('tanggal_mulai');
            $table->date('tanggal_selesai')->nullable();
            $table->time('waktu_mulai');
            $table->time('waktu_selesai');
            $table->unsignedInteger('kuota_peserta')->nullable();
            $table->boolean('is_public')->default(true); // true = publik bisa lihat info dasar; false = khusus anggota internal
            $table->string('status')->default('direncanakan'); // direncanakan, berjalan, selesai, dibatalkan
            $table->text('gambar_banner')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('kegiatan');
        Schema::dropIfExists('kategori_kegiatan');
    }
};
