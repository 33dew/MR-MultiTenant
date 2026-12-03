<?php

namespace App\Orders;

use App\Models\Order;

final readonly class PlacedOrder
{
    public function __construct(
        public Order $order,
        public bool $wasCreated,
    ) {}
}
