<?php

namespace App\Orders\Dashboard;

use App\Support\Money\Money;

final readonly class TopProduct
{
    public function __construct(
        public int $productId,
        public string $name,
        public string $sku,
        public int $quantity,
        public Money $revenue,
    ) {}
}
