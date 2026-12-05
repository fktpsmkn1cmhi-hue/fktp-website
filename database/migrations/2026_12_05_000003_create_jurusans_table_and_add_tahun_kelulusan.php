<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('jurusans')) {
            Schema::create('jurusans', function (Blueprint $table) {
                $table->id();
                $table->string('kode', 20)->unique();
                $table->string('nama', 120)->unique();
                $table->unsignedTinyInteger('lama_studi')->default(3); // 3 atau 4 tahun
                $table->timestamps();
            });

            $now = now();
            DB::table('jurusans')->insert([
                ['kode' => 'SIJA', 'nama' => 'Sistem Informasi Jaringan dan Aplikasi', 'lama_studi' => 4, 'created_at' => $now, 'updated_at' => $now],
                ['kode' => 'RPL', 'nama' => 'Rekayasa Perangkat Lunak', 'lama_studi' => 3, 'created_at' => $now, 'updated_at' => $now],
                ['kode' => 'TKJ', 'nama' => 'Teknik Komputer dan Jaringan', 'lama_studi' => 3, 'created_at' => $now, 'updated_at' => $now],
                ['kode' => 'MEKA', 'nama' => 'Teknik Mekatronika', 'lama_studi' => 4, 'created_at' => $now, 'updated_at' => $now],
                ['kode' => 'TOI', 'nama' => 'Teknik Otomasi Industri', 'lama_studi' => 4, 'created_at' => $now, 'updated_at' => $now],
                ['kode' => 'TEI', 'nama' => 'Teknik Elektronika Industri', 'lama_studi' => 4, 'created_at' => $now, 'updated_at' => $now],
                ['kode' => 'TEDK', 'nama' => 'Teknik Elektronika Daya dan Komunikasi', 'lama_studi' => 4, 'created_at' => $now, 'updated_at' => $now],
                ['kode' => 'TPTU', 'nama' => 'Teknik Pendingin dan Tata Udara', 'lama_studi' => 4, 'created_at' => $now, 'updated_at' => $now],
                ['kode' => 'IOP', 'nama' => 'Instrumentasi dan Otomatisasi Proses', 'lama_studi' => 4, 'created_at' => $now, 'updated_at' => $now],
                ['kode' => 'PSPT', 'nama' => 'Produksi dan Siaran Program Televisi', 'lama_studi' => 3, 'created_at' => $now, 'updated_at' => $now],
            ]);
        }

        Schema::table('angkatans', function (Blueprint $table) {
            if (! Schema::hasColumn('angkatans', 'tahun_kelulusan')) {
                $table->unsignedSmallInteger('tahun_kelulusan')->nullable()->after('tahun');
            }
        });

        DB::table('angkatans')
            ->whereNull('tahun_kelulusan')
            ->update(['tahun_kelulusan' => DB::raw('tahun + 3')]);

        Schema::table('anggota_profiles', function (Blueprint $table) {
            if (! Schema::hasColumn('anggota_profiles', 'tahun_kelulusan')) {
                $table->unsignedSmallInteger('tahun_kelulusan')->nullable()->after('tahun_angkatan')->index();
            }
        });
    }

    public function down(): void
    {
        Schema::table('anggota_profiles', function (Blueprint $table) {
            if (Schema::hasColumn('anggota_profiles', 'tahun_kelulusan')) {
                $table->dropIndex(['tahun_kelulusan']);
                $table->dropColumn('tahun_kelulusan');
            }
        });

        Schema::table('angkatans', function (Blueprint $table) {
            if (Schema::hasColumn('angkatans', 'tahun_kelulusan')) {
                $table->dropColumn('tahun_kelulusan');
            }
        });

        Schema::dropIfExists('jurusans');
    }
};
