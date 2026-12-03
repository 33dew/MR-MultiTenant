<?php

namespace App\Http\Resources\Admin;

use App\Http\Resources\MoneyResource;
use App\Orders\Dashboard\CurrencySales;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property CurrencySales $resource
 */
final class CurrencySalesResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'currency' => $this->resource->revenue->currency,
            'revenue' => new MoneyResource($this->resource->revenue),
            'orders_count' => $this->resource->ordersCount,
            'average_order_value' => new MoneyResource($this->resource->averageOrderValue()),
        ];
    }
}
