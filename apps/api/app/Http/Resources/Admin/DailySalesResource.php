<?php

namespace App\Http\Resources\Admin;

use App\Http\Resources\MoneyResource;
use App\Orders\Dashboard\DailySales;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property DailySales $resource
 */
final class DailySalesResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'date' => $this->resource->date->toDateString(),
            'orders_count' => $this->resource->ordersCount,
            'revenue' => MoneyResource::collection($this->resource->revenue),
        ];
    }
}
