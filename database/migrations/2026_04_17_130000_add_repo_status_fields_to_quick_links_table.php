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
        Schema::table('quick_links', function (Blueprint $table) {
            $table->json('repo_status_data')->nullable()->after('type');
            $table->timestamp('repo_status_updated_at')->nullable()->after('repo_status_data');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('quick_links', function (Blueprint $table) {
            $table->dropColumn([
                'repo_status_data',
                'repo_status_updated_at',
            ]);
        });
    }
};
