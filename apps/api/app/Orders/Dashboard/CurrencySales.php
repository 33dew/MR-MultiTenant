<?php

namespace App\Orders\Dashboard;

use App\Support\Money\Money;

final readonly class CurrencySales
{
    public function __construct(
        public Money $revenue,
        public int $ordersCount,
    ) {}

    public function averageOrderValue(): Money
    {
        return Money::of(
            $this->ordersCount === 0 ? 0 : intdiv($this->revenue->amount, $this->ordersCount),
            $this->revenue->currency,
        );
    }
}
