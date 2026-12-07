<?php

namespace App\Media;

use App\Exceptions\ConflictException;

final class MediaInUse extends ConflictException
{
    /** @param  list<string>  $usages */
    public static function by(array $usages): self
    {
        return new self(__('errors.media.in_use', ['usages' => implode(', ', $usages)]), 'media_in_use');
    }
}
