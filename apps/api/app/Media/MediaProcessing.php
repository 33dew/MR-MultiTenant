<?php

namespace App\Media;

use App\Enums\MediaStatus;
use App\Models\Media;
use Illuminate\Contracts\Bus\Dispatcher;
use Throwable;

final readonly class MediaProcessing
{
    public function __construct(private Dispatcher $bus) {}

    public function start(Media $media): void
    {
        try {
            $this->bus->dispatch(new ProcessMedia($media->id));
        } catch (Throwable $exception) {
            report($exception);
            $media->forceFill(['status' => MediaStatus::Failed])->save();
        }
    }
}
