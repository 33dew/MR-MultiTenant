<?php

namespace App\Orders;

use App\Enums\OrderStatus;
use App\Exceptions\ConflictException;

final class InvalidOrderTransition extends ConflictException
{
    public static function between(OrderStatus $from, OrderStatus $to): self
    {
        return new self(__('errors.order.invalid_transition', ['from' => $from->value, 'to' => $to->value]), 'invalid_order_transition');
    }
}
