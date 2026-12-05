<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('anggota_profiles', function (Blueprint $table) {
            $table->string('jabatan')->nullable()->after('status'); // ketua, sekretaris, bendahara, anggota
            $table->string('divisi')->nullable()->after('jabatan'); // Robotika, Multimedia, Riset IoT, dll
        });
    }

    public function down(): void
    {
        Schema::table('anggota_profiles', function (Blueprint $table) {
            $table->dropColumn(['jabatan', 'divisi']);
        });
    }
};
