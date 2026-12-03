<?php

namespace App\Http\Resources\Admin;

use App\Http\Resources\AddressResource;
use App\Models\Customer;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Customer
 */
final class CustomerResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'email' => $this->email,
            'first_name' => $this->first_name,
            'last_name' => $this->last_name,
            'phone' => $this->phone,
            'registered_store' => $this->whenLoaded('registeredStore', fn () => $this->registeredStore === null ? null : [
                'id' => $this->registeredStore->id,
                'slug' => $this->registeredStore->slug,
                'name' => $this->registeredStore->name,
            ]),
            'orders_count' => $this->whenCounted('orders'),
            'addresses' => AddressResource::collection($this->whenLoaded('addresses')),
            'orders' => OrderResource::collection($this->whenLoaded('orders')),
            'created_at' => $this->created_at,
        ];
    }
}
