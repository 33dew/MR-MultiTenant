<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('carts', function (Blueprint $table) {
            $table->string('idempotency_key')->nullable();
            $table->unsignedInteger('version')->default(1);
        });

        DB::statement('CREATE UNIQUE INDEX carts_open_idempotency_key_unique ON carts (store_id, idempotency_key) WHERE idempotency_key IS NOT NULL AND checked_out_at IS NULL');
    }

    public function down(): void
    {
        DB::statement('DROP INDEX IF EXISTS carts_open_idempotency_key_unique');

        Schema::table('carts', function (Blueprint $table) {
            $table->dropColumn(['idempotency_key', 'version']);
        });
    }
};
