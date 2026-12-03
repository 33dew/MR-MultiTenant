<?php

namespace App\Carts;

use App\Exceptions\ConflictException;

final class CartChanged extends ConflictException
{
    public static function sinceVersion(int $expected, int $actual): self
    {
        return new self(__('errors.cart.changed', ['expected' => $expected, 'actual' => $actual]), 'cart_changed');
    }
}
