<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('addresses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->constrained()->cascadeOnDelete();
            $table->string('full_name');
            $table->string('street');
            $table->string('city', 100);
            $table->string('postal_code', 16);
            $table->char('country_code', 2)->default('PL');
            $table->boolean('is_default')->default(false);
            $table->timestamps();
        });

        DB::statement('CREATE UNIQUE INDEX addresses_single_default_unique ON addresses (customer_id) WHERE is_default');
    }

    public function down(): void
    {
        Schema::dropIfExists('addresses');
    }
};
