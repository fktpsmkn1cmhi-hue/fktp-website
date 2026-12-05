<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (! Schema::hasColumn('users', 'verification_requested_at')) {
                $table->timestamp('verification_requested_at')->nullable()->after('verified_by')->index();
            }
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (Schema::hasColumn('users', 'verification_requested_at')) {
                $table->dropIndex(['verification_requested_at']);
                $table->dropColumn('verification_requested_at');
            }
        });
    }
};
