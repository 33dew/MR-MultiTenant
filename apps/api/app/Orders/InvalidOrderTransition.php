<?php

namespace App\Orders;

use App\Enums\OrderStatus;
use App\Exceptions\ConflictException;

final class InvalidOrderTransition extends ConflictException
{
    public static function between(OrderStatus $from, OrderStatus $to): self
    {
        return new self("An order cannot change status from {$from->value} to {$to->value}.");
    }
}
