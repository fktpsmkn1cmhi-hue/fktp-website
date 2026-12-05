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
        Schema::table('pendaftaran_calon_anggota', function (Blueprint $table) {
            //
            $table->string('username_otomatis')->nullable()->after('alasan_gabung');
            $table->string('password_otomatis')->nullable()->after('username_otomatis');
            $table->foreignId('user_id')->nullable()->after('password_otomatis')->constrained('users')->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('pendaftaran_calon_anggota', function (Blueprint $table) {
            //
            $table->dropForeign(['user_id']);
            $table->dropColumn(['username_otomatis', 'password_otomatis', 'user_id']);
        });
    }
};
