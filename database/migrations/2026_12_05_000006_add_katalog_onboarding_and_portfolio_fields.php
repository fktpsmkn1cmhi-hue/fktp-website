<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('anggota_profiles', function (Blueprint $table) {
            if (! Schema::hasColumn('anggota_profiles', 'pengalaman')) {
                $table->text('pengalaman')->nullable()->after('bio');
            }
            if (! Schema::hasColumn('anggota_profiles', 'onboarding_completed')) {
                $table->boolean('onboarding_completed')->default(true)->after('status');
            }
        });

        Schema::table('portofolios', function (Blueprint $table) {
            if (! Schema::hasColumn('portofolios', 'peran')) {
                $table->string('peran', 120)->nullable()->after('kategori');
            }
            if (! Schema::hasColumn('portofolios', 'teknologi')) {
                $table->string('teknologi', 300)->nullable()->after('peran');
            }
            if (! Schema::hasColumn('portofolios', 'tahun')) {
                $table->unsignedSmallInteger('tahun')->nullable()->after('teknologi');
            }
            if (! Schema::hasColumn('portofolios', 'gambar_path')) {
                $table->string('gambar_path')->nullable()->after('tahun');
            }
            $table->string('file_path')->nullable()->change();
            $table->string('file_name')->nullable()->change();
            $table->string('mime_type', 100)->nullable()->change();
            $table->unsignedBigInteger('file_size')->nullable()->default(0)->change();
        });

        Schema::table('pendaftaran_calon_anggota', function (Blueprint $table) {
            if (! Schema::hasColumn('pendaftaran_calon_anggota', 'angkatan_sekolah')) {
                $table->unsignedSmallInteger('angkatan_sekolah')->nullable()->after('jurusan');
            }
            $table->string('kelas', 50)->nullable()->change();
        });

        if (! Schema::hasTable('profile_change_requests')) {
            Schema::create('profile_change_requests', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->string('target_type', 30); // profil | keahlian | portofolio
                $table->string('action', 20); // update | delete
                $table->unsignedBigInteger('target_id')->nullable();
                $table->json('payload')->nullable();
                $table->string('reason', 500)->nullable();
                $table->string('status', 20)->default('pending'); // pending | approved | rejected
                $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamp('reviewed_at')->nullable();
                $table->string('review_note', 500)->nullable();
                $table->timestamps();

                $table->index(['user_id', 'status']);
                $table->index(['status', 'created_at']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('profile_change_requests');

        Schema::table('pendaftaran_calon_anggota', function (Blueprint $table) {
            if (Schema::hasColumn('pendaftaran_calon_anggota', 'angkatan_sekolah')) {
                $table->dropColumn('angkatan_sekolah');
            }
        });

        Schema::table('portofolios', function (Blueprint $table) {
            $cols = array_filter(['peran', 'teknologi', 'tahun', 'gambar_path'], fn ($c) => Schema::hasColumn('portofolios', $c));
            if (! empty($cols)) {
                $table->dropColumn($cols);
            }
        });

        Schema::table('anggota_profiles', function (Blueprint $table) {
            $cols = array_filter(['pengalaman', 'onboarding_completed'], fn ($c) => Schema::hasColumn('anggota_profiles', $c));
            if (! empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};
