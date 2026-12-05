<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('berita', function (Blueprint $table) {
            if (! Schema::hasColumn('berita', 'target_audiens')) {
                $table->string('target_audiens', 30)->default('publik')->after('is_published')->index();
            }
        });
    }

    public function down(): void
    {
        Schema::table('berita', function (Blueprint $table) {
            if (Schema::hasColumn('berita', 'target_audiens')) {
                $table->dropIndex(['target_audiens']);
                $table->dropColumn('target_audiens');
            }
        });
    }
};
