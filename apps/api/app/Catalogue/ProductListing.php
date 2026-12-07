<?php

namespace App\Catalogue;

use App\Models\Product;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final readonly class ProductListing
{
    /** @param  LengthAwarePaginator<int, Product>  $products */
    public function __construct(
        public LengthAwarePaginator $products,
        public ProductFacets $facets,
    ) {}
}
