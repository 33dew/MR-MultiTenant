<?php

namespace App\Http\Resources;

use App\Seo\MappedProduct;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property MappedProduct $resource
 */
final class MappedProductResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $product = $this->resource;

        return [
            'slug' => $product->slug,
            'name' => $product->name,
            'summary' => $product->summary,
            'price' => new MoneyResource($product->price),
            'availability' => $product->availability,
            'lead_time_days' => $product->leadTimeDays,
            'updated_at' => $product->updatedAt->toIso8601String(),
        ];
    }
}
