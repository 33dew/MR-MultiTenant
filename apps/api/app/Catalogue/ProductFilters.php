<?php

namespace App\Catalogue;

use App\Enums\ProductAvailability;
use App\Enums\ProductSort;

final readonly class ProductFilters
{
    /**
     * @param  list<string>  $slugs
     * @param  list<ProductAvailability>  $availability
     */
    public function __construct(
        public ?string $category = null,
        public ?string $search = null,
        public ProductSort $sort = ProductSort::Position,
        public int $perPage = 24,
        public array $slugs = [],
        public ?int $priceMin = null,
        public ?int $priceMax = null,
        public array $availability = [],
    ) {}
}
