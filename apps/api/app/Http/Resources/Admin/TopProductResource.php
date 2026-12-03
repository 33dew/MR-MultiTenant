<?php

namespace App\Http\Resources\Admin;

use App\Http\Resources\MoneyResource;
use App\Orders\Dashboard\TopProduct;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property TopProduct $resource
 */
final class TopProductResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'product_id' => $this->resource->productId,
            'name' => $this->resource->name,
            'sku' => $this->resource->sku,
            'quantity' => $this->resource->quantity,
            'revenue' => new MoneyResource($this->resource->revenue),
        ];
    }
}
