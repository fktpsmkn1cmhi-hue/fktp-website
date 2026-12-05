<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (! Schema::hasColumn('users', 'is_verified')) {
                $table->boolean('is_verified')->default(false)->after('email_verified_at')->index();
            }
            if (! Schema::hasColumn('users', 'verified_at')) {
                $table->timestamp('verified_at')->nullable()->after('is_verified');
            }
            if (! Schema::hasColumn('users', 'verified_by')) {
                $table->foreignId('verified_by')->nullable()->after('verified_at')->constrained('users')->nullOnDelete();
            }
        });

        // Admin yang sudah ada otomatis berstatus terverifikasi
        DB::table('users')
            ->where('role', 'admin')
            ->where('is_verified', false)
            ->update([
                'is_verified' => true,
                'verified_at' => now(),
            ]);

        Schema::table('anggota_profiles', function (Blueprint $table) {
            if (! Schema::hasColumn('anggota_profiles', 'bio')) {
                $table->text('bio')->nullable()->after('minat_bakat');
            }
            if (! Schema::hasColumn('anggota_profiles', 'keahlian')) {
                $table->text('keahlian')->nullable()->after('bio');
            }

            $table->index('angkatan', 'anggota_profiles_angkatan_index');
            $table->index('divisi', 'anggota_profiles_divisi_index');
        });

        // Pastikan tidak ada duplikat user_id sebelum menambahkan unique constraint
        $duplicates = DB::table('anggota_profiles')
            ->select('user_id', DB::raw('MIN(id) as keep_id'))
            ->groupBy('user_id')
            ->havingRaw('COUNT(*) > 1')
            ->get();

        foreach ($duplicates as $dup) {
            DB::table('anggota_profiles')
                ->where('user_id', $dup->user_id)
                ->where('id', '!=', $dup->keep_id)
                ->delete();
        }

        Schema::table('anggota_profiles', function (Blueprint $table) {
            $table->unique('user_id', 'anggota_profiles_user_id_unique');
        });

        if (! Schema::hasTable('portofolios')) {
            Schema::create('portofolios', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->string('judul', 150);
                $table->text('deskripsi');
                $table->string('kategori', 80)->default('Karya Teknologi');
                $table->string('file_path', 255);
                $table->string('file_name', 255);
                $table->string('mime_type', 100);
                $table->unsignedBigInteger('file_size');
                $table->string('tautan_eksternal', 255)->nullable();
                $table->date('tanggal_karya')->nullable();
                $table->timestamps();
                $table->softDeletes();

                $table->index(['user_id', 'created_at'], 'portofolios_user_created_index');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('portofolios');

        Schema::table('anggota_profiles', function (Blueprint $table) {
            $table->dropUnique('anggota_profiles_user_id_unique');
            $table->dropIndex('anggota_profiles_angkatan_index');
            $table->dropIndex('anggota_profiles_divisi_index');

            if (Schema::hasColumn('anggota_profiles', 'keahlian')) {
                $table->dropColumn('keahlian');
            }
            if (Schema::hasColumn('anggota_profiles', 'bio')) {
                $table->dropColumn('bio');
            }
        });

        Schema::table('users', function (Blueprint $table) {
            if (Schema::hasColumn('users', 'verified_by')) {
                $table->dropConstrainedForeignId('verified_by');
            }
            if (Schema::hasColumn('users', 'verified_at')) {
                $table->dropColumn('verified_at');
            }
            if (Schema::hasColumn('users', 'is_verified')) {
                $table->dropColumn('is_verified');
            }
        });
    }
};
