<?php

namespace App\Http\Resources;

use App\Catalogue\CategoryCount;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property CategoryCount $resource
 */
final class CategoryCountResource extends JsonResource
{
    /** @return array{slug: string, count: int} */
    public function toArray(Request $request): array
    {
        return [
            'slug' => $this->resource->slug,
            'count' => $this->resource->count,
        ];
    }
}
