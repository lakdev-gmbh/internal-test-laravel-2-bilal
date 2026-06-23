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
        Schema::create('clockodo_settings', function (Blueprint $table) {
            $table->id();
            $table->boolean('log_clockodo_ids')->default(true);
            $table->json('enforced_clockodo_projects')->nullable();
            $table->json('ignored_clockodo_projects')->nullable();
            $table->integer('default_rounding_minutes')->default(15);
            $table->string('backup_email')->nullable();
            $table->integer('start_hour')->default(2);
            $table->integer('end_hour')->default(26);
            $table->string('timezone')->default('Europe/Berlin');
            $table->json('cached_clockodo_projects')->nullable();
            $table->timestamp('projects_cache_updated_at')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('clockodo_settings');
    }
};
