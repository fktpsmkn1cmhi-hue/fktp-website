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
        if (! Schema::hasTable('aktivitas_sistem')) {
            Schema::create('aktivitas_sistem', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('modul', 50);
                $table->string('aksi', 50);
                $table->text('deskripsi');
                $table->json('metadata')->nullable();
                $table->timestamps();

                $table->index(['modul', 'aksi']);
                $table->index('created_at');
            });
        }

        if (! Schema::hasTable('notifikasi_admin')) {
            Schema::create('notifikasi_admin', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('judul', 255);
                $table->text('pesan');
                $table->string('tipe', 50)->default('info');
                $table->string('tautan', 2048)->nullable();
                $table->boolean('is_read')->default(false);
                $table->timestamps();

                $table->index(['is_read', 'created_at']);
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('notifikasi_admin');
        Schema::dropIfExists('aktivitas_sistem');
    }
};
