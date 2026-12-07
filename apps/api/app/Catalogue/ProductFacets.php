<?php

namespace App\Catalogue;

use App\Support\Money\Money;

final readonly class ProductFacets
{
    /** @param  list<CategoryCount>  $categories */
    public function __construct(
        public int $inStock,
        public int $madeToOrder,
        public int $outOfStock,
        public ?Money $priceMin,
        public ?Money $priceMax,
        public array $categories,
    ) {}
}
