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
        Schema::create('websites', function (Blueprint $table) {
            $table->id();
            $table->string('url');
            $table->string('name');
            $table->string('type'); // e.g. 'Drupal', 'Laravel', etc.
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->json('status_data')->nullable(); // Store API response data for status
            $table->boolean('status_checking_enabled')->default(true); // Enable/disable status checking
            $table->string('status_password')->nullable(); // Optional password for status checking
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('websites');
    }
};
