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
        Schema::create('notulensi_rapat', function (Blueprint $table) {
            $table->id();
            $table->foreignId('notulis_id')->constrained('users')->cascadeOnDelete();
            $table->string('judul');
            $table->string('tipe_rapat');
            $table->string('divisi')->nullable();
            $table->date('tanggal_rapat');
            $table->string('tempat');
            $table->text('agenda');
            $table->text('hasil_keputusan');
            $table->string('peserta_hadir')->nullable();
            $table->text('file_lampiran_url')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('notulensi_rapat');
    }
};
