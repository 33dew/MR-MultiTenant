<?php

namespace App\Http\Resources;

use App\Support\Money\Money;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property Money $resource
 */
final class MoneyResource extends JsonResource
{
    /** @return array{amount: int, currency: string} */
    public function toArray(Request $request): array
    {
        return [
            'amount' => $this->resource->amount,
            'currency' => $this->resource->currency->value,
        ];
    }
}
