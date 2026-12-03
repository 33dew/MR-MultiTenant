<?php

namespace App\Stores;

use App\Exceptions\ConflictException;

final class StoreHasOrders extends ConflictException
{
    public static function cannotDelete(): self
    {
        return new self('A store with orders cannot be deleted. Deactivate it instead.');
    }

    public static function cannotChangePrefix(): self
    {
        return new self('The order number prefix cannot change once the store has orders.');
    }
}
