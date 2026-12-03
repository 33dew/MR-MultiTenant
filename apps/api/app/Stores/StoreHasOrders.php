<?php

namespace App\Stores;

use App\Exceptions\ConflictException;

final class StoreHasOrders extends ConflictException
{
    public static function cannotDelete(): self
    {
        return new self(__('errors.store_has_orders.cannot_delete'), 'store_has_orders');
    }

    public static function cannotChangePrefix(): self
    {
        return new self(__('errors.store_has_orders.cannot_change_prefix'), 'store_has_orders');
    }
}
