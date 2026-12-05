<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('materi_kegiatan', function (Blueprint $table) {
            $table->id();
            $table->foreignId('uploader_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('kegiatan_id')->nullable()->constrained('kegiatan')->nullOnDelete();
            $table->string('judul');
            $table->string('slug')->unique();
            $table->string('kategori')->default('materi'); // materi, draft, modul, desain_pdh
            $table->text('deskripsi')->nullable();
            $table->string('file_url')->nullable();
            $table->string('status')->default('siap'); // draft, review, disetujui, siap
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('materi_kegiatan');
    }
};
