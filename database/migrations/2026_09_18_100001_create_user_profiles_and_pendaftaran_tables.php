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
        Schema::create('anggota_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('kelas'); // Contoh: X-RPL 1, XI-MIPA 2
            $table->string('jurusan')->nullable();
            $table->string('angkatan')->nullable(); // Contoh: 2025/2026
            $table->string('status')->default('aktif'); // aktif, alumni, cuti
            $table->text('minat_bakat')->nullable();
            $table->timestamps();
        });

        Schema::create('pendaftaran_calon_anggota', function (Blueprint $table) {
            $table->id();
            $table->string('nama_lengkap');
            $table->string('no_hp'); // Nomor WhatsApp/HP aktif
            $table->string('email')->nullable(); // Email (wajib saat diangkat jadi user akun anggota)
            $table->string('kelas');
            $table->string('jurusan')->nullable();
            $table->text('alasan_gabung');
            $table->string('status')->default('menunggu_konfirmasi'); // menunggu_konfirmasi, diterima, ditolak
            $table->text('catatan_admin')->nullable();
            $table->foreignId('dikonfirmasi_oleh')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('dikonfirmasi_pada')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('pendaftaran_calon_anggota');
        Schema::dropIfExists('anggota_profiles');
    }
};
