<?php

namespace App\Orders\Dashboard;

use App\Enums\OrderStatus;
use Carbon\CarbonImmutable;

final readonly class DashboardReport
{
    /**
     * @param  list<CurrencySales>  $sales
     * @param  array<value-of<OrderStatus>, int>  $ordersByStatus
     * @param  list<TopProduct>  $topProducts
     * @param  list<DailySales>  $daily
     */
    public function __construct(
        public CarbonImmutable $from,
        public CarbonImmutable $to,
        public int $ordersCount,
        public array $sales,
        public array $ordersByStatus,
        public array $topProducts,
        public array $daily,
    ) {}
}
