<?php

namespace App\Http\Resources\Admin;

use App\Orders\Dashboard\DashboardReport;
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
            'sales' => CurrencySalesResource::collection($report->sales),
            'orders_by_status' => $report->ordersByStatus,
            'top_products' => TopProductResource::collection($report->topProducts),
            'daily' => DailySalesResource::collection($report->daily),
        ];
    }
}
