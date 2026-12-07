<?php

namespace App\Media;

use App\Exceptions\ConflictException;

final class MediaNotFailed extends ConflictException
{
    public static function make(): self
    {
        return new self(__('errors.media.not_failed'), 'media_not_failed');
    }
}
