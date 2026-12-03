<?php

namespace App\Http\Resources;

use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Product
 */
class ProductSummaryResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'sku' => $this->sku,
            'price' => new MoneyResource($this->price),
            'availability' => $this->availability(),
            'stock_quantity' => $this->stock_quantity,
            'images' => ProductImageResource::collection($this->whenLoaded('images')),
        ];
    }
}
