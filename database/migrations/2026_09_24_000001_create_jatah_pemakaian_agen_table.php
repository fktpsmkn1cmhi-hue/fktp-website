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
        Schema::create('jatah_pemakaian_agen', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('jenis_fitur');
            $table->date('tanggal');
            $table->unsignedInteger('jumlah_pemakaian')->default(0);
            $table->timestamps();

            $table->unique(['user_id', 'jenis_fitur', 'tanggal'], 'uniq_user_fitur_tgl');
            $table->index(['tanggal', 'jenis_fitur']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('jatah_pemakaian_agen');
    }
};
