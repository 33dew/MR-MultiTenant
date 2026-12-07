<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('media', function (Blueprint $table) {
            $table->id();
            $table->string('disk', 32);
            $table->string('path')->unique();
            $table->string('original_name');
            $table->string('mime_type', 64);
            $table->unsignedBigInteger('size');
            $table->unsignedInteger('width')->nullable();
            $table->unsignedInteger('height')->nullable();
            $table->string('alt')->default('');
            $table->unsignedTinyInteger('focal_x')->nullable();
            $table->unsignedTinyInteger('focal_y')->nullable();
            $table->jsonb('variants')->default('[]');
            $table->string('status', 16)->default('processing');
            $table->timestamps();

            $table->index(['created_at', 'id']);
        });

        DB::statement("ALTER TABLE media ADD CONSTRAINT media_status_check CHECK (status IN ('processing', 'ready', 'failed'))");
        DB::statement("ALTER TABLE media ADD CONSTRAINT media_ready_variants_check CHECK (status <> 'ready' OR jsonb_array_length(variants) > 0)");
        DB::statement('ALTER TABLE media ADD CONSTRAINT media_focal_point_check CHECK ((focal_x IS NULL) = (focal_y IS NULL) AND focal_x <= 100 AND focal_y <= 100)');

        Schema::create('store_page_media', function (Blueprint $table) {
            $table->foreignId('store_page_id')->constrained()->cascadeOnDelete();
            $table->foreignId('media_id')->constrained()->cascadeOnDelete();
            $table->boolean('in_draft')->default(false);
            $table->boolean('in_published')->default(false);

            $table->primary(['store_page_id', 'media_id']);
            $table->index(['media_id', 'in_published']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('store_page_media');
        Schema::dropIfExists('media');
    }
};
