<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('websites', function (Blueprint $table) {
            // Enable/disable backups for this website
            $table->boolean('backup_enabled')->default(false)->after('status_password');
            // GFS retention settings (Grandfather-Father-Son)
            $table->integer('backup_daily_count')->default(14)->after('backup_enabled');
            $table->integer('backup_weekly_count')->default(8)->after('backup_daily_count');
            $table->integer('backup_monthly_count')->default(12)->after('backup_weekly_count');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('websites', function (Blueprint $table) {
            $table->dropColumn([
                'backup_enabled',
                'backup_daily_count',
                'backup_weekly_count',
                'backup_monthly_count',
            ]);
        });
    }
};
