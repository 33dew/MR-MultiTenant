<?php

namespace App\Catalogue;

use App\Enums\ProductSort;

final readonly class ProductFilters
{
    /** @param  list<string>  $slugs */
    public function __construct(
        public ?string $category = null,
        public ?string $search = null,
        public ProductSort $sort = ProductSort::Position,
        public int $perPage = 24,
        public array $slugs = [],
    ) {}
}
