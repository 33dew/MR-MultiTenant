<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('legal_documents', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('store_id')->constrained()->cascadeOnDelete();
            $table->string('type', 32);
            $table->unsignedInteger('version');
            $table->string('title', 160);
            $table->text('body');
            $table->date('effective_from');
            $table->boolean('is_template')->default(false);
            $table->timestamps();

            $table->unique(['store_id', 'type', 'version']);
            $table->unique(['id', 'store_id']);
        });

        DB::statement("ALTER TABLE legal_documents ADD CONSTRAINT legal_documents_type_check CHECK (type IN ('terms', 'privacy', 'cookies', 'returns', 'shipping', 'contact'))");
        DB::statement('ALTER TABLE legal_documents ADD CONSTRAINT legal_documents_version_check CHECK (version >= 1)');

        Schema::table('orders', function (Blueprint $table): void {
            $table->unsignedBigInteger('accepted_terms_id')->nullable();
            $table->unsignedBigInteger('accepted_privacy_id')->nullable();

            $table->foreign(['accepted_terms_id', 'store_id'])->references(['id', 'store_id'])->on('legal_documents')->restrictOnDelete();
            $table->foreign(['accepted_privacy_id', 'store_id'])->references(['id', 'store_id'])->on('legal_documents')->restrictOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->dropForeign(['accepted_terms_id', 'store_id']);
            $table->dropForeign(['accepted_privacy_id', 'store_id']);
            $table->dropColumn(['accepted_terms_id', 'accepted_privacy_id']);
        });

        Schema::dropIfExists('legal_documents');
    }
};
