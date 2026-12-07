<?php

namespace App\Http\Resources;

use App\Catalogue\ProductFacets;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property ProductFacets $resource
 */
final class ProductFacetsResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $facets = $this->resource;

        return [
            'availability' => [
                'in_stock' => $facets->inStock,
                'made_to_order' => $facets->madeToOrder,
                'out_of_stock' => $facets->outOfStock,
            ],
            'price' => [
                'min' => $facets->priceMin === null ? null : new MoneyResource($facets->priceMin),
                'max' => $facets->priceMax === null ? null : new MoneyResource($facets->priceMax),
            ],
            'categories' => CategoryCountResource::collection($facets->categories),
        ];
    }
}
