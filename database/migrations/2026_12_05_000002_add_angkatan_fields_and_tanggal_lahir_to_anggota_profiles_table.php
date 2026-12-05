<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('angkatans')) {
            Schema::create('angkatans', function (Blueprint $table) {
                $table->id();
                $table->unsignedSmallInteger('angkatan_fktp')->unique();
                $table->unsignedSmallInteger('angkatan_sekolah');
                $table->unsignedSmallInteger('tahun')->unique();
                $table->timestamps();
            });

            DB::table('angkatans')->insert([
                'angkatan_fktp' => 1,
                'angkatan_sekolah' => 51,
                'tahun' => 2026,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        Schema::table('anggota_profiles', function (Blueprint $table) {
            if (! Schema::hasColumn('anggota_profiles', 'tanggal_lahir')) {
                $table->date('tanggal_lahir')->nullable()->after('jabatan');
            }
            if (! Schema::hasColumn('anggota_profiles', 'angkatan_fktp')) {
                $table->unsignedSmallInteger('angkatan_fktp')->nullable()->after('angkatan')->index();
            }
            if (! Schema::hasColumn('anggota_profiles', 'angkatan_sekolah')) {
                $table->unsignedSmallInteger('angkatan_sekolah')->nullable()->after('angkatan_fktp')->index();
            }
            if (! Schema::hasColumn('anggota_profiles', 'tahun_angkatan')) {
                $table->unsignedSmallInteger('tahun_angkatan')->nullable()->after('angkatan_sekolah')->index();
            }
        });

        // Backfill data angkatan lama ke Angkatan 1 (@51) tahun 2026 tanpa menghapus data lama
        DB::table('anggota_profiles')
            ->whereNull('angkatan_fktp')
            ->update([
                'angkatan_fktp' => 1,
                'angkatan_sekolah' => 51,
                'tahun_angkatan' => 2026,
                'angkatan' => 'Angkatan 1 (@51)',
            ]);
    }

    public function down(): void
    {
        Schema::table('anggota_profiles', function (Blueprint $table) {
            if (Schema::hasColumn('anggota_profiles', 'tahun_angkatan')) {
                $table->dropIndex(['tahun_angkatan']);
                $table->dropColumn('tahun_angkatan');
            }
            if (Schema::hasColumn('anggota_profiles', 'angkatan_sekolah')) {
                $table->dropIndex(['angkatan_sekolah']);
                $table->dropColumn('angkatan_sekolah');
            }
            if (Schema::hasColumn('anggota_profiles', 'angkatan_fktp')) {
                $table->dropIndex(['angkatan_fktp']);
                $table->dropColumn('angkatan_fktp');
            }
            if (Schema::hasColumn('anggota_profiles', 'tanggal_lahir')) {
                $table->dropColumn('tanggal_lahir');
            }
        });

        Schema::dropIfExists('angkatans');
    }
};
