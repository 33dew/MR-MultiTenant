<?php

namespace App\Media\Actions;

use App\Enums\MediaStatus;
use App\Media\MediaNotFailed;
use App\Media\MediaProcessing;
use App\Models\Media;
use Illuminate\Support\Facades\DB;

final readonly class RetryMediaProcessing
{
    public function __construct(private MediaProcessing $processing) {}

    /** @throws MediaNotFailed */
    public function __invoke(Media $media): Media
    {
        $locked = DB::transaction(function () use ($media): Media {
            $locked = Media::query()->whereKey($media->id)->lockForUpdate()->firstOrFail();

            if ($locked->status !== MediaStatus::Failed) {
                throw MediaNotFailed::make();
            }

            $locked->status = MediaStatus::Processing;
            $locked->save();

            return $locked;
        });

        $this->processing->start($locked);

        return $locked->refresh();
    }
}
