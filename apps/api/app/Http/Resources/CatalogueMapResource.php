<?php

namespace App\Http\Resources;

use App\Seo\CatalogueMap;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property CatalogueMap $resource
 */
final class CatalogueMapResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $map = $this->resource;

        return [
            'categories' => MappedCategoryResource::collection($map->categories),
            'products' => [
                'total' => $map->productCount,
                'made_to_order' => $map->madeToOrderCount,
                'per_page' => $map->pageSize,
                'last_page' => $map->lastPage(),
            ],
            'updated_at' => $map->updatedAt?->toIso8601String(),
        ];
    }
}
