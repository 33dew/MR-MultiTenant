<?php

namespace App\Orders\Dashboard;

use App\Enums\Currency;
use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\OrderItem;
use App\Support\Money\Money;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use stdClass;

final readonly class SalesDashboard
{
    private const int TOP_PRODUCTS = 5;

    public function report(int $days): DashboardReport
    {
        $to = CarbonImmutable::now();
        $from = $to->startOfDay()->subDays($days - 1);
        $byStatus = $this->ordersByStatus($from);

        return new DashboardReport(
            from: $from,
            to: $to,
            ordersCount: array_sum($byStatus),
            sales: $this->sales($from),
            ordersByStatus: $byStatus,
            topProducts: $this->topProducts($from),
            daily: $this->daily($from, $to),
        );
    }

    /** @return Builder<Order> */
    private function placedSince(CarbonImmutable $from): Builder
    {
        return Order::query()->where('placed_at', '>=', $from);
    }

    /** @return list<CurrencySales> */
    private function sales(CarbonImmutable $from): array
    {
        return array_values($this->rows(
            $this->placedSince($from)
                ->countingAsRevenue()
                ->selectRaw('currency, sum(total) as revenue, count(*) as orders_count')
                ->groupBy('currency')
                ->orderBy('currency'),
        )->map(fn (stdClass $row): CurrencySales => new CurrencySales(
            revenue: self::money($row->revenue, $row->currency),
            ordersCount: self::int($row->orders_count),
        ))->all());
    }

    /** @return array<value-of<OrderStatus>, int> */
    private function ordersByStatus(CarbonImmutable $from): array
    {
        $counts = $this->rows(
            $this->placedSince($from)->selectRaw('status, count(*) as orders_count')->groupBy('status'),
        )->mapWithKeys(fn (stdClass $row): array => [self::string($row->status) => self::int($row->orders_count)]);

        $result = [];

        foreach (OrderStatus::cases() as $status) {
            $count = $counts->get($status->value);
            $result[$status->value] = is_int($count) ? $count : 0;
        }

        return $result;
    }

    /** @return list<TopProduct> */
    private function topProducts(CarbonImmutable $from): array
    {
        $orderIds = $this->placedSince($from)->countingAsRevenue()->select('orders.id');

        $query = OrderItem::query()
            ->whereIn('order_id', $orderIds)
            ->whereNotNull('product_id')
            ->selectRaw('product_id, currency, (array_agg(name order by id desc))[1] as name, (array_agg(sku order by id desc))[1] as sku')
            ->selectRaw('sum(quantity) as quantity, sum(total) as revenue')
            ->groupBy('product_id', 'currency')
            ->orderByDesc('quantity')
            ->orderByDesc('revenue')
            ->orderBy('product_id')
            ->limit(self::TOP_PRODUCTS);

        return array_values($this->rows($query)->map(fn (stdClass $row): TopProduct => new TopProduct(
            productId: self::int($row->product_id),
            name: self::string($row->name),
            sku: self::string($row->sku),
            quantity: self::int($row->quantity),
            revenue: self::money($row->revenue, $row->currency),
        ))->all());
    }

    /** @return list<DailySales> */
    private function daily(CarbonImmutable $from, CarbonImmutable $to): array
    {
        $revenueStatuses = implode(', ', array_map(fn (OrderStatus $status): string => "'{$status->value}'", OrderStatus::revenueStatuses()));
        $rows = $this->rows(
            $this->placedSince($from)
                ->selectRaw("to_char(placed_at, 'YYYY-MM-DD') as day, currency, count(*) as orders_count")
                ->selectRaw("coalesce(sum(total) filter (where status in ({$revenueStatuses})), 0) as revenue")
                ->groupByRaw("to_char(placed_at, 'YYYY-MM-DD'), currency")
                ->orderBy('currency'),
        );

        $ordersCount = [];
        $revenue = [];

        foreach ($rows as $row) {
            $day = self::string($row->day);
            $ordersCount[$day] = ($ordersCount[$day] ?? 0) + self::int($row->orders_count);

            if (self::int($row->revenue) > 0) {
                $revenue[$day][] = self::money($row->revenue, $row->currency);
            }
        }

        $days = [];

        for ($date = $from; $date->lessThanOrEqualTo($to); $date = $date->addDay()) {
            $day = $date->toDateString();
            $days[] = new DailySales($date, $ordersCount[$day] ?? 0, $revenue[$day] ?? []);
        }

        return $days;
    }

    /**
     * @template TModel of \Illuminate\Database\Eloquent\Model
     *
     * @param  Builder<TModel>  $query
     * @return Collection<int, stdClass>
     */
    private function rows(Builder $query): Collection
    {
        /** @var Collection<int, stdClass> $rows */
        $rows = $query->toBase()->get();

        return $rows;
    }

    private static function money(mixed $amount, mixed $currency): Money
    {
        return Money::of(self::int($amount), Currency::from(self::string($currency)));
    }

    private static function int(mixed $value): int
    {
        return is_numeric($value) ? (int) $value : 0;
    }

    private static function string(mixed $value): string
    {
        return is_scalar($value) ? (string) $value : '';
    }
}
