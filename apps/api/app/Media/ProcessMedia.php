<?php

namespace App\Media;

use App\Enums\MediaStatus;
use App\Models\Media;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Throwable;

final class ProcessMedia implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /** @var list<int> */
    public array $backoff = [10, 60];

    public int $timeout = 120;

    public function __construct(public readonly int $mediaId) {}

    public function handle(MediaProcessor $processor): void
    {
        $media = Media::query()->find($this->mediaId);

        if ($media !== null) {
            $processor->process($media);
        }
    }

    public function failed(?Throwable $exception): void
    {
        Media::query()->whereKey($this->mediaId)->update(['status' => MediaStatus::Failed]);
    }
}
