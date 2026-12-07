<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->string('meta_title')->nullable();
            $table->string('meta_description', 500)->nullable();
            $table->unsignedSmallInteger('lead_time_days')->nullable();
            $table->jsonb('specs')->default('[]');
            $table->jsonb('faq')->default('[]');
            $table->index('price');
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropIndex(['price']);
            $table->dropColumn(['meta_title', 'meta_description', 'lead_time_days', 'specs', 'faq']);
        });
    }
};
