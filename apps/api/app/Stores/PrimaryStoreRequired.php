<?php

namespace App\Stores;

use App\Exceptions\ConflictException;

final class PrimaryStoreRequired extends ConflictException
{
    public static function cannotDelete(): self
    {
        return new self(__('errors.primary_store.cannot_delete'));
    }

    public static function cannotDemote(): self
    {
        return new self(__('errors.primary_store.cannot_demote'));
    }

    public static function mustBeActive(): self
    {
        return new self(__('errors.primary_store.must_be_active'));
    }
}
