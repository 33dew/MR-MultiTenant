<?php

namespace App\Catalogue;

use App\Enums\ProductSort;

final readonly class ProductFilters
{
    public function __construct(
        public ?string $category = null,
        public ?string $search = null,
        public ProductSort $sort = ProductSort::Position,
        public int $perPage = 24,
    ) {}
}
