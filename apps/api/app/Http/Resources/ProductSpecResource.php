<?php

namespace App\Http\Resources;

use App\Catalogue\ProductSpec;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property ProductSpec $resource
 */
final class ProductSpecResource extends JsonResource
{
    /** @return array{label: string, value: string} */
    public function toArray(Request $request): array
    {
        return $this->resource->toArray();
    }
}
