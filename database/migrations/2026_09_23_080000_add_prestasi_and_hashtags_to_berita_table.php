<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('berita', function (Blueprint $table) {
            $table->string('tipe_prestasi')->nullable()->after('kategori_id'); // piala, medali, sertifikat
            $table->string('rincian_prestasi')->nullable()->after('tipe_prestasi'); // misal: Juara 1 Robotika Nasional
            $table->string('hashtags')->nullable()->after('caption_gambar'); // misal: #robotika #inovasi #prestasi
        });

        // Pastikan kategori "Karya & Inovasi" tersedia di kategori_berita
        if (Schema::hasTable('kategori_berita')) {
            $exists = DB::table('kategori_berita')->where('slug', 'karya-dan-inovasi')->exists();
            if (! $exists) {
                DB::table('kategori_berita')->insert([
                    'nama' => 'Karya & Inovasi',
                    'slug' => 'karya-dan-inovasi',
                    'warna_badge' => 'purple',
                    'deskripsi' => 'Riset, penemuan, dan karya inovasi teknologi buatan siswa FKTP.',
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('berita', function (Blueprint $table) {
            $table->dropColumn(['tipe_prestasi', 'rincian_prestasi', 'hashtags']);
        });
    }
};
