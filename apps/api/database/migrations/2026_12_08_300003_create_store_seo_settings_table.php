<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('store_seo_settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('store_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('title_template', 120)->nullable();
            $table->string('meta_description', 500)->nullable();
            $table->foreignId('og_image_media_id')->nullable()->index()->constrained('media')->restrictOnDelete();
            $table->boolean('is_indexable')->default(true);
            $table->string('organization_name')->nullable();
            $table->string('vat_id', 32)->nullable();
            $table->string('street_address')->nullable();
            $table->string('postal_code', 16)->nullable();
            $table->string('city', 120)->nullable();
            $table->char('country_code', 2)->nullable();
            $table->string('email')->nullable();
            $table->string('phone', 32)->nullable();
            $table->jsonb('social_links')->default('[]');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('store_seo_settings');
    }
};
