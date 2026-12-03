<?php

namespace App\Http\Resources\Admin;

use App\Http\Resources\MoneyResource;
use App\Orders\Dashboard\CurrencySales;
use App\Orders\Dashboard\DailySales;
use App\Orders\Dashboard\DashboardReport;
use App\Orders\Dashboard\TopProduct;
use App\Support\Money\Money;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property DashboardReport $resource
 */
final class DashboardResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $report = $this->resource;

        return [
            'from' => $report->from->toDateString(),
            'to' => $report->to->toDateString(),
            'orders_count' => $report->ordersCount,
            'sales' => array_map(fn (CurrencySales $sales): array => [
                'currency' => $sales->revenue->currency,
                'revenue' => new MoneyResource($sales->revenue),
                'orders_count' => $sales->ordersCount,
                'average_order_value' => new MoneyResource($sales->averageOrderValue()),
            ], $report->sales),
            'orders_by_status' => $report->ordersByStatus,
            'top_products' => array_map(fn (TopProduct $product): array => [
                'product_id' => $product->productId,
                'name' => $product->name,
                'sku' => $product->sku,
                'quantity' => $product->quantity,
                'revenue' => new MoneyResource($product->revenue),
            ], $report->topProducts),
            'daily' => array_map(fn (DailySales $day): array => [
                'date' => $day->date->toDateString(),
                'orders_count' => $day->ordersCount,
                'revenue' => array_map(fn (Money $money): MoneyResource => new MoneyResource($money), $day->revenue),
            ], $report->daily),
        ];
    }
}
