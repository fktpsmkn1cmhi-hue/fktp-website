<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('anggota_profiles', function (Blueprint $table) {
            if (! Schema::hasColumn('anggota_profiles', 'email_kontak')) {
                $table->string('email_kontak', 150)->nullable()->after('keahlian');
            }
            if (! Schema::hasColumn('anggota_profiles', 'tampilkan_email')) {
                $table->boolean('tampilkan_email')->default(true)->after('email_kontak');
            }
            if (! Schema::hasColumn('anggota_profiles', 'tampilkan_tanggal_lahir')) {
                $table->boolean('tampilkan_tanggal_lahir')->default(true)->after('tampilkan_email');
            }
        });

        Schema::table('portofolios', function (Blueprint $table) {
            if (! Schema::hasColumn('portofolios', 'original_file_path')) {
                $table->string('original_file_path', 500)->nullable()->after('file_path');
            }
            if (! Schema::hasColumn('portofolios', 'watermark_paths')) {
                $table->json('watermark_paths')->nullable()->after('original_file_path');
            }
            if (! Schema::hasColumn('portofolios', 'watermark_cover_path')) {
                $table->string('watermark_cover_path', 500)->nullable()->after('watermark_paths');
            }
            if (! Schema::hasColumn('portofolios', 'watermark_status')) {
                $table->string('watermark_status', 30)->default('processing')->after('watermark_cover_path');
            }
            if (! Schema::hasColumn('portofolios', 'watermark_error')) {
                $table->string('watermark_error', 500)->nullable()->after('watermark_status');
            }
        });

        if (! Schema::hasTable('portofolio_access_logs')) {
            Schema::create('portofolio_access_logs', function (Blueprint $table) {
                $table->id();
                $table->foreignId('portofolio_id')->constrained('portofolios')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->string('ip_address', 45)->index();
                $table->string('user_agent', 255)->nullable();
                $table->unsignedSmallInteger('halaman')->default(1);
                $table->timestamp('created_at')->useCurrent();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('portofolio_access_logs');
    }
};
