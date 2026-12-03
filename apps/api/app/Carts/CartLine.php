<?php

namespace App\Carts;

use App\Models\Product;
use App\Support\Money\Money;

final readonly class CartLine
{
    public function __construct(
        public Product $product,
        public int $quantity,
        public Money $unitPrice,
        public Money $total,
        public ?LineProblem $problem,
    ) {}

    public function isAvailable(): bool
    {
        return $this->problem === null;
    }
}
