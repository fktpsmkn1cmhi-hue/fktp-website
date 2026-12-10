<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Tabel Libur Kas (satu tanggal hanya boleh libur satu kali)
        if (! Schema::hasTable('libur_kas')) {
            Schema::create('libur_kas', function (Blueprint $table) {
                $table->id();
                $table->date('tanggal')->unique();
                $table->string('alasan', 100);
                $table->foreignId('dibuat_oleh')->nullable()->constrained('users')->nullOnDelete();
                $table->foreignId('deleted_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();
                $table->softDeletes();
            });
        }

        // 2. Tabel Kekurangan Kas (terbawa ke minggu aktif selanjutnya, 1 kekurangan per anggota per minggu asal)
        if (! Schema::hasTable('kekurangan_kas')) {
            Schema::create('kekurangan_kas', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->foreignId('periode_asal_id')->constrained('periode_kas')->cascadeOnDelete();
                $table->foreignId('periode_tujuan_id')->nullable()->constrained('periode_kas')->nullOnDelete();
                $table->foreignId('pembayaran_asal_id')->nullable()->constrained('pembayaran_kas')->nullOnDelete();
                $table->unsignedInteger('jumlah');
                $table->unsignedInteger('jumlah_terbayar')->default(0);
                $table->string('status', 20)->default('terbawa'); // terbawa | terlunasi | dibatalkan
                $table->foreignId('terlunasi_pada_periode_id')->nullable()->constrained('periode_kas')->nullOnDelete();
                $table->timestamp('terlunasi_at')->nullable();
                $table->foreignId('dibuat_oleh')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();

                $table->unique(['user_id', 'periode_asal_id']);
            });
        }

        // 3. Perluas pembayaran_kas untuk mendukung status lunas_kurang & jejak kekurangan terbawa
        Schema::table('pembayaran_kas', function (Blueprint $table) {
            if (! Schema::hasColumn('pembayaran_kas', 'kekurangan_dibawa')) {
                $table->unsignedInteger('kekurangan_dibawa')->default(0)->after('nominal_tagihan');
            }
            if (! Schema::hasColumn('pembayaran_kas', 'lunas_dengan_kekurangan')) {
                $table->boolean('lunas_dengan_kekurangan')->default(false)->after('kekurangan_dibawa');
            }
        });

        // 4. Tambah kolom deleted_by pada seluruh tabel yang masuk ke "Baru Dihapus" (tanpa menghapus data lama)
        $trashTables = [
            'laporan_kegiatan',
            'materi_kegiatan',
            'dokumentasi_kegiatan',
            'berita',
            'users',
            'pendaftaran_calon_anggota',
            'kegiatan',
            'notulensi_rapat',
            'pemasukan_kas',
            'template_laporan',
        ];

        foreach ($trashTables as $tableName) {
            if (Schema::hasTable($tableName) && ! Schema::hasColumn($tableName, 'deleted_by')) {
                Schema::table($tableName, function (Blueprint $table) {
                    $table->foreignId('deleted_by')->nullable()->constrained('users')->nullOnDelete();
                });
            }
        }
    }

    public function down(): void
    {
        $trashTables = [
            'laporan_kegiatan',
            'materi_kegiatan',
            'dokumentasi_kegiatan',
            'berita',
            'users',
            'pendaftaran_calon_anggota',
            'kegiatan',
            'notulensi_rapat',
            'pemasukan_kas',
            'template_laporan',
        ];

        foreach ($trashTables as $tableName) {
            if (Schema::hasTable($tableName) && Schema::hasColumn($tableName, 'deleted_by')) {
                Schema::table($tableName, function (Blueprint $table) {
                    $table->dropConstrainedForeignId('deleted_by');
                });
            }
        }

        Schema::table('pembayaran_kas', function (Blueprint $table) {
            if (Schema::hasColumn('pembayaran_kas', 'lunas_dengan_kekurangan')) {
                $table->dropColumn('lunas_dengan_kekurangan');
            }
            if (Schema::hasColumn('pembayaran_kas', 'kekurangan_dibawa')) {
                $table->dropColumn('kekurangan_dibawa');
            }
        });

        Schema::dropIfExists('kekurangan_kas');
        Schema::dropIfExists('libur_kas');
    }
};
