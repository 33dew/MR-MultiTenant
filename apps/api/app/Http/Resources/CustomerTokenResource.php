<?php

namespace App\Http\Resources;

use App\Auth\IssuedToken;
use App\Models\Customer;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property IssuedToken<Customer> $resource
 */
final class CustomerTokenResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'token' => $this->resource->plainTextToken,
            'token_type' => 'Bearer',
            'expires_at' => $this->resource->expiresAt,
            'customer' => new CustomerResource($this->resource->user),
        ];
    }
}
