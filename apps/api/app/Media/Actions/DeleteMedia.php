<?php

namespace App\Media\Actions;

use App\Media\MediaInUse;
use App\Media\MediaProcessor;
use App\Media\MediaUsage;
use App\Models\Media;
use App\Models\ProductImage;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

final readonly class DeleteMedia
{
    public function __construct(private MediaUsage $usage) {}

    /** @throws MediaInUse */
    public function __invoke(Media $media): void
    {
        DB::transaction(function () use ($media): void {
            $locked = Media::query()->whereKey($media->id)->lockForUpdate()->firstOrFail();

            if ($this->usage->isUsed($locked)) {
                throw MediaInUse::by($this->usage->describe($locked));
            }

            ProductImage::query()->where('media_id', $locked->id)->delete();
            $locked->delete();

            DB::afterCommit(function () use ($locked): void {
                Storage::disk($locked->disk)->delete($locked->path);
                Storage::disk(Media::VARIANTS_DISK)->delete(MediaProcessor::paths($locked->variants));
            });
        });
    }
}
