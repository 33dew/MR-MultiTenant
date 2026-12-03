<?php

namespace App\Carts;

use App\Exceptions\ConflictException;

final class CartClosed extends ConflictException
{
    public static function alreadyCheckedOut(): self
    {
        return new self('This cart has already been checked out.');
    }
}
