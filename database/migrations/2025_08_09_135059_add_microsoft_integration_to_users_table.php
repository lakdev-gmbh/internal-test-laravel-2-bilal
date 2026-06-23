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
        Schema::table('users', function (Blueprint $table) {
            $table->string('microsoft_id')->nullable()->unique();
            $table->text('microsoft_access_token')->nullable();
            $table->text('microsoft_refresh_token')->nullable();
            $table->timestamp('microsoft_token_expires_at')->nullable();
            $table->string('microsoft_email')->nullable();
            $table->string('microsoft_display_name')->nullable();
            $table->boolean('microsoft_contact_sync_enabled')->default(false);
            $table->timestamp('microsoft_connected_at')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'microsoft_id',
                'microsoft_access_token',
                'microsoft_refresh_token',
                'microsoft_token_expires_at',
                'microsoft_email',
                'microsoft_display_name',
                'microsoft_contact_sync_enabled',
                'microsoft_connected_at'
            ]);
        });
    }
};
