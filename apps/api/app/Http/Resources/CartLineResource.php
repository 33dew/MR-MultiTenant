<?php

namespace App\Http\Resources;

use App\Carts\CartLine;
use App\Carts\LineProblem;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property CartLine $resource
 */
final class CartLineResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $line = $this->resource;
        $listed = $line->problem !== LineProblem::Unavailable;

        return [
            'product_id' => $line->product->id,
            'name' => $line->product->name,
            'product' => $listed ? new ProductSummaryResource($line->product) : null,
            'quantity' => $line->quantity,
            'unit_price' => $listed ? new MoneyResource($line->unitPrice) : null,
            'total' => $listed ? new MoneyResource($line->total) : null,
            'is_available' => $line->isAvailable(),
            'problem' => $line->problem,
        ];
    }
}
