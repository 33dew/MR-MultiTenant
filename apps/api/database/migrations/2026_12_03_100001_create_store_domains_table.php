<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('store_domains', function (Blueprint $table) {
            $table->id();
            $table->foreignId('store_id')->constrained()->cascadeOnDelete();
            $table->string('host')->unique();
            $table->boolean('is_primary')->default(false);
            $table->timestamps();
        });

        DB::statement('CREATE UNIQUE INDEX store_domains_single_primary_unique ON store_domains (store_id) WHERE is_primary');
    }

    public function down(): void
    {
        Schema::dropIfExists('store_domains');
    }
};
