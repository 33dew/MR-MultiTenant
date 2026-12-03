<?php

namespace App\Orders\Dashboard;

use App\Support\Money\Money;
use Carbon\CarbonImmutable;

final readonly class DailySales
{
    /** @param  list<Money>  $revenue */
    public function __construct(
        public CarbonImmutable $date,
        public int $ordersCount,
        public array $revenue,
    ) {}
}
