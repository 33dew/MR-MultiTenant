<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;

return new class extends Migration
{
    private const string DISK = 'public';

    public function up(): void
    {
        Schema::table('product_images', function (Blueprint $table) {
            $table->foreignId('media_id')->nullable()->after('product_id')->constrained()->restrictOnDelete();
        });

        $disk = Storage::disk(self::DISK);

        foreach (DB::table('product_images')->orderBy('id')->get(['id', 'path', 'alt', 'created_at']) as $image) {
            $path = is_string($image->path) ? $image->path : '';
            $media = DB::table('media')->where('path', $path)->value('id');

            $dimensions = $disk->exists($path) ? @getimagesize($disk->path($path)) : false;

            $media ??= DB::table('media')->insertGetId([
                'disk' => self::DISK,
                'path' => $path,
                'original_name' => basename($path),
                'mime_type' => $this->mimeType($path),
                'size' => $disk->exists($path) ? $disk->size($path) : 0,
                'width' => $dimensions === false ? null : $dimensions[0],
                'height' => $dimensions === false ? null : $dimensions[1],
                'alt' => is_string($image->alt) ? $image->alt : '',
                'variants' => $dimensions === false ? '[]' : json_encode([['width' => $dimensions[0], 'height' => $dimensions[1], 'path' => $path]], JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES),
                'status' => $dimensions === false ? 'failed' : 'ready',
                'created_at' => $image->created_at,
                'updated_at' => now(),
            ]);

            DB::table('product_images')->where('id', $image->id)->update(['media_id' => $media]);
        }

        Schema::table('product_images', function (Blueprint $table) {
            $table->foreignId('media_id')->nullable(false)->change();
            $table->dropColumn(['path', 'alt']);
            $table->unique(['product_id', 'media_id']);
        });
    }

    public function down(): void
    {
        Schema::table('product_images', function (Blueprint $table) {
            $table->dropUnique(['product_id', 'media_id']);
            $table->string('path')->nullable();
            $table->string('alt')->nullable();
        });

        DB::statement("UPDATE product_images SET path = media.path, alt = NULLIF(media.alt, '') FROM media WHERE media.id = product_images.media_id");

        Schema::table('product_images', function (Blueprint $table) {
            $table->string('path')->nullable(false)->change();
            $table->dropConstrainedForeignId('media_id');
        });
    }

    private function mimeType(string $path): string
    {
        return match (strtolower(pathinfo($path, PATHINFO_EXTENSION))) {
            'png' => 'image/png',
            'webp' => 'image/webp',
            'avif' => 'image/avif',
            'svg' => 'image/svg+xml',
            default => 'image/jpeg',
        };
    }
};
