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
        Schema::table('projects', function (Blueprint $table) {
            // Backup slug for storage path (e.g., "sons") - IMMUTABLE after creation!
            $table->string('backup_slug')->nullable()->unique()->after('ticket_system_id');
            // FTPS Sub-Account credentials (username like "u12345-sons")
            $table->string('backup_ftps_user')->nullable()->after('backup_slug');
            // Password is encrypted via model cast
            $table->text('backup_ftps_password')->nullable()->after('backup_ftps_user');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('projects', function (Blueprint $table) {
            $table->dropColumn([
                'backup_slug',
                'backup_ftps_user',
                'backup_ftps_password',
            ]);
        });
    }
};
