<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('pengeluaran_kas')) {
            Schema::create('pengeluaran_kas', function (Blueprint $table) {
                $table->id();
                $table->string('kategori', 60); // Operasional | Konsumsi | Perlengkapan | Kegiatan | Lainnya
                $table->unsignedInteger('nominal');
                $table->date('tanggal');
                $table->string('catatan', 500)->nullable();
                $table->string('bukti_path', 500)->nullable();
                $table->foreignId('dicatat_oleh')->nullable()->constrained('users')->nullOnDelete();
                $table->foreignId('deleted_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();
                $table->softDeletes();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('pengeluaran_kas');
    }
};
