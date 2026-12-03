<?php

namespace App\Http\Resources;

use App\Orders\ShippingAddress;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property ShippingAddress $resource
 */
final class ShippingAddressResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'full_name' => $this->resource->fullName,
            'street' => $this->resource->street,
            'city' => $this->resource->city,
            'postal_code' => $this->resource->postalCode,
            'country_code' => $this->resource->countryCode,
            'phone' => $this->resource->phone,
        ];
    }
}
