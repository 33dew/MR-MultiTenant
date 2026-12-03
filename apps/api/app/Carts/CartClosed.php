<?php

namespace App\Carts;

use App\Exceptions\ConflictException;

final class CartClosed extends ConflictException
{
    public static function alreadyCheckedOut(): self
    {
        return new self(__('errors.cart.checked_out'), 'cart_checked_out');
    }
}
