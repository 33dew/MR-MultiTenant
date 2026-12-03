<?php

namespace App\Stores;

use App\Exceptions\ConflictException;

final class PrimaryStoreRequired extends ConflictException
{
    public static function cannotDelete(): self
    {
        return new self('The primary store cannot be deleted. Make another store primary first.');
    }

    public static function cannotDemote(): self
    {
        return new self('The primary store cannot be demoted. Make another store primary instead.');
    }

    public static function mustBeActive(): self
    {
        return new self('The primary store must be active.');
    }
}
