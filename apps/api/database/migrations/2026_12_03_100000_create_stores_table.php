<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stores', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('name');
            $table->boolean('is_primary')->default(false);
            $table->boolean('is_active')->default(true);
            $table->char('currency', 3)->default('PLN');
            $table->string('locale', 10)->default('pl');
            $table->string('order_number_prefix', 16)->unique();
            $table->jsonb('theme')->default('{}');
            $table->timestamps();
        });

        DB::statement('CREATE UNIQUE INDEX stores_single_primary_unique ON stores (is_primary) WHERE is_primary');
    }

    public function down(): void
    {
        Schema::dropIfExists('stores');
    }
};
