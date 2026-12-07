<?php

namespace App\Http\Resources\Admin;

use App\Enums\OrderStatus;
use App\Http\Resources\LegalDocumentSummaryResource;
use App\Http\Resources\MoneyResource;
use App\Http\Resources\OrderItemResource;
use App\Http\Resources\ShippingAddressResource;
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
            'id' => $this->id,
            'number' => $this->number,
            'status' => $this->status,
            /** @var list<OrderStatus> */
            'allowed_transitions' => $this->status->allowedTransitions(),
            'store' => $this->whenLoaded('store', fn () => $this->store === null ? null : [
                'id' => $this->store->id,
                'slug' => $this->store->slug,
                'name' => $this->store->name,
            ]),
            'customer' => $this->whenLoaded('customer', fn () => $this->customer === null ? null : [
                'id' => $this->customer->id,
                'email' => $this->customer->email,
                'name' => $this->customer->fullName(),
            ]),
            'email' => $this->email,
            'currency' => $this->currency,
            'subtotal' => new MoneyResource($this->subtotal),
            'shipping' => new MoneyResource($this->shipping_total),
            'total' => new MoneyResource($this->total),
            'items_count' => $this->whenCounted('items'),
            'shipping_address' => new ShippingAddressResource(ShippingAddress::fromArray($this->shipping_address)),
            'items' => OrderItemResource::collection($this->whenLoaded('items')),
            'accepted_documents' => $this->when(
                $this->relationLoaded('acceptedTerms') && $this->relationLoaded('acceptedPrivacy'),
                fn () => LegalDocumentSummaryResource::collection(array_values(array_filter([$this->acceptedTerms, $this->acceptedPrivacy]))),
            ),
            'placed_at' => $this->placed_at,
            'paid_at' => $this->paid_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
