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
        Schema::create('user_microsoft_contacts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->foreignId('client_contact_id')->constrained()->onDelete('cascade');
            $table->string('microsoft_contact_id');
            $table->timestamp('microsoft_synced_at')->nullable();
            $table->timestamps();

            // Ensure one record per user-contact combination
            $table->unique(['user_id', 'client_contact_id']);
            
            // Index for faster lookups
            $table->index(['user_id', 'microsoft_contact_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('user_microsoft_contacts');
    }
};
