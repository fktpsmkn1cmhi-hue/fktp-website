<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('users', 'verification_reason')) {
            Schema::table('users', function (Blueprint $table) {
                $table->text('verification_reason')->nullable()->after('verification_requested_at');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('users', 'verification_reason')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('verification_reason');
            });
        }
    }
};
