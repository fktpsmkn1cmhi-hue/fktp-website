<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Perluas tabel notulensi_rapat (tanpa menghapus data lama)
        Schema::table('notulensi_rapat', function (Blueprint $table) {
            if (! Schema::hasColumn('notulensi_rapat', 'jam_rapat')) {
                $table->string('jam_rapat', 20)->nullable()->after('tanggal_rapat');
            }
            if (! Schema::hasColumn('notulensi_rapat', 'pembahasan')) {
                $table->longText('pembahasan')->nullable()->after('agenda');
            }
            if (! Schema::hasColumn('notulensi_rapat', 'status')) {
                $table->string('status', 20)->default('terbit')->after('hasil_keputusan');
            }
            if (! Schema::hasColumn('notulensi_rapat', 'lampiran_path')) {
                $table->string('lampiran_path', 500)->nullable()->after('file_lampiran_url');
            }
            if (! Schema::hasColumn('notulensi_rapat', 'lampiran_name')) {
                $table->string('lampiran_name', 255)->nullable()->after('lampiran_path');
            }
            if (! Schema::hasColumn('notulensi_rapat', 'lampiran_mime')) {
                $table->string('lampiran_mime', 100)->nullable()->after('lampiran_name');
            }
            if (! Schema::hasColumn('notulensi_rapat', 'lampiran_size')) {
                $table->unsignedBigInteger('lampiran_size')->nullable()->after('lampiran_mime');
            }
        });

        if (! Schema::hasTable('notulensi_peserta')) {
            Schema::create('notulensi_peserta', function (Blueprint $table) {
                $table->id();
                $table->foreignId('notulensi_id')->constrained('notulensi_rapat')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->timestamps();

                $table->unique(['notulensi_id', 'user_id']);
            });
        }

        if (! Schema::hasTable('notulensi_tindak_lanjut')) {
            Schema::create('notulensi_tindak_lanjut', function (Blueprint $table) {
                $table->id();
                $table->foreignId('notulensi_id')->constrained('notulensi_rapat')->cascadeOnDelete();
                $table->string('uraian', 500);
                $table->foreignId('penanggung_jawab_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('penanggung_jawab_nama', 150)->nullable();
                $table->date('tenggat')->nullable();
                $table->string('status', 20)->default('belum');
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('notulensi_komentar')) {
            Schema::create('notulensi_komentar', function (Blueprint $table) {
                $table->id();
                $table->foreignId('notulensi_id')->constrained('notulensi_rapat')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->text('isi');
                $table->timestamps();
            });
        }

        // 2. Perpustakaan Template Laporan + Versi
        if (! Schema::hasTable('template_laporan')) {
            Schema::create('template_laporan', function (Blueprint $table) {
                $table->id();
                $table->string('nama', 180);
                $table->string('kategori', 80)->default('Lainnya');
                $table->text('deskripsi')->nullable();
                $table->unsignedBigInteger('active_version_id')->nullable();
                $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();
                $table->softDeletes();
            });
        }

        if (! Schema::hasTable('template_laporan_versi')) {
            Schema::create('template_laporan_versi', function (Blueprint $table) {
                $table->id();
                $table->foreignId('template_laporan_id')->constrained('template_laporan')->cascadeOnDelete();
                $table->unsignedInteger('versi')->default(1);
                $table->string('catatan_versi', 255)->nullable();
                $table->string('file_path', 500);
                $table->string('file_name', 255);
                $table->string('mime_type', 120)->nullable();
                $table->unsignedBigInteger('file_size')->default(0);
                $table->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();
            });
        }

        // Perluas tabel laporan_kegiatan untuk storage privat + kategori + periode
        Schema::table('laporan_kegiatan', function (Blueprint $table) {
            if (! Schema::hasColumn('laporan_kegiatan', 'kategori')) {
                $table->string('kategori', 80)->nullable()->after('nama_kegiatan');
            }
            if (! Schema::hasColumn('laporan_kegiatan', 'periode')) {
                $table->string('periode', 80)->nullable()->after('kategori');
            }
            if (! Schema::hasColumn('laporan_kegiatan', 'template_laporan_id')) {
                $table->foreignId('template_laporan_id')->nullable()->after('kegiatan_id')->constrained('template_laporan')->nullOnDelete();
            }
            if (! Schema::hasColumn('laporan_kegiatan', 'private_file_path')) {
                $table->string('private_file_path', 500)->nullable()->after('file_laporan_url');
            }
            if (! Schema::hasColumn('laporan_kegiatan', 'private_file_name')) {
                $table->string('private_file_name', 255)->nullable()->after('private_file_path');
            }
            if (! Schema::hasColumn('laporan_kegiatan', 'private_mime_type')) {
                $table->string('private_mime_type', 120)->nullable()->after('private_file_name');
            }
            if (! Schema::hasColumn('laporan_kegiatan', 'private_file_size')) {
                $table->unsignedBigInteger('private_file_size')->nullable()->after('private_mime_type');
            }
        });

        // 3. Keuangan & Kas Anggota
        if (! Schema::hasTable('pengaturan_kas')) {
            Schema::create('pengaturan_kas', function (Blueprint $table) {
                $table->id();
                $table->unsignedInteger('nominal_standar')->default(5000);
                $table->string('periode_tipe', 20)->default('mingguan'); // mingguan | bulanan
                $table->string('hari_rutin', 20)->default('Sabtu');
                $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('periode_kas')) {
            Schema::create('periode_kas', function (Blueprint $table) {
                $table->id();
                $table->string('nama', 120);
                $table->string('tipe', 20)->default('mingguan'); // mingguan | bulanan
                $table->date('tanggal_mulai');
                $table->date('tanggal_selesai');
                $table->unsignedInteger('nominal_standar')->default(5000);
                $table->timestamps();

                $table->unique(['tipe', 'tanggal_mulai']);
            });
        }

        if (! Schema::hasTable('pembayaran_kas')) {
            Schema::create('pembayaran_kas', function (Blueprint $table) {
                $table->id();
                $table->foreignId('periode_kas_id')->constrained('periode_kas')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->unsignedInteger('nominal_bayar')->default(0);
                $table->unsignedInteger('nominal_tagihan')->default(5000);
                $table->string('status', 20)->default('belum'); // lunas | sebagian | belum | dispensasi
                $table->date('tanggal_bayar')->nullable();
                $table->string('catatan', 255)->nullable();
                $table->foreignId('dicatat_oleh')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();

                $table->unique(['periode_kas_id', 'user_id']);
            });
        }

        if (! Schema::hasTable('dispensasi_kas')) {
            Schema::create('dispensasi_kas', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->unique()->constrained('users')->cascadeOnDelete();
                $table->string('alasan', 500);
                $table->boolean('aktif')->default(true);
                $table->date('berlaku_sampai')->nullable();
                $table->foreignId('dibuat_oleh')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('pemasukan_kas')) {
            Schema::create('pemasukan_kas', function (Blueprint $table) {
                $table->id();
                $table->string('sumber', 60); // Pembina/Alumni | Sekolah | Kas Anggota | Lainnya
                $table->unsignedInteger('nominal');
                $table->date('tanggal');
                $table->string('catatan', 500)->nullable();
                $table->string('bukti_path', 500)->nullable();
                $table->foreignId('periode_kas_id')->nullable()->unique()->constrained('periode_kas')->nullOnDelete();
                $table->boolean('is_otomatis')->default(false);
                $table->foreignId('dicatat_oleh')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();
                $table->softDeletes();
            });
        }

        if (! Schema::hasTable('riwayat_perubahan')) {
            Schema::create('riwayat_perubahan', function (Blueprint $table) {
                $table->id();
                $table->string('modul', 60)->index();
                $table->string('entitas_tipe', 80);
                $table->unsignedBigInteger('entitas_id')->index();
                $table->string('aksi', 40);
                $table->string('ringkasan', 500);
                $table->json('perubahan')->nullable();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('riwayat_perubahan');
        Schema::dropIfExists('pemasukan_kas');
        Schema::dropIfExists('dispensasi_kas');
        Schema::dropIfExists('pembayaran_kas');
        Schema::dropIfExists('periode_kas');
        Schema::dropIfExists('pengaturan_kas');
        Schema::dropIfExists('notulensi_komentar');
        Schema::dropIfExists('notulensi_tindak_lanjut');
        Schema::dropIfExists('notulensi_peserta');
        Schema::dropIfExists('template_laporan_versi');
        Schema::dropIfExists('template_laporan');
    }
};
