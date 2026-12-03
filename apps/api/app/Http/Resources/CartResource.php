<?php

namespace App\Http\Resources;

use App\Carts\CartSummary;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property CartSummary $resource
 */
final class CartResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $cart = $this->resource->cart;

        return [
            'id' => $cart->id,
            'version' => $cart->version,
            'is_guest' => $cart->customer_id === null,
            'currency' => $this->resource->currency,
            'items' => CartLineResource::collection($this->resource->lines),
            'items_count' => $this->resource->itemsCount(),
            'subtotal' => new MoneyResource($this->resource->subtotal),
            'shipping' => new MoneyResource($this->resource->shipping),
            'total' => new MoneyResource($this->resource->total),
            'expires_at' => $cart->expires_at,
        ];
    }
}
