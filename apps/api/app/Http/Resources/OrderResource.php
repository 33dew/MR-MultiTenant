<?php

namespace App\Http\Resources;

use App\Models\Order;
use App\Orders\ShippingAddress;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Order
 */
final class OrderResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'number' => $this->number,
            'status' => $this->status,
            'email' => $this->email,
            'currency' => $this->currency,
            'subtotal' => new MoneyResource($this->subtotal),
            'shipping' => new MoneyResource($this->shipping_total),
            'total' => new MoneyResource($this->total),
            'shipping_address' => new ShippingAddressResource(ShippingAddress::fromArray($this->shipping_address)),
            'items' => OrderItemResource::collection($this->whenLoaded('items')),
            'placed_at' => $this->placed_at,
            'paid_at' => $this->paid_at,
        ];
    }
}
