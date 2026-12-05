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
        Schema::create('materi_teks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('materi_id')->constrained('materi_kegiatan')->cascadeOnDelete();
            $table->unsignedInteger('urutan');
            $table->longText('isi');
            $table->unsignedInteger('jumlah_karakter');
            $table->timestamps();

            $table->index(['materi_id', 'urutan']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('materi_teks');
    }
};
