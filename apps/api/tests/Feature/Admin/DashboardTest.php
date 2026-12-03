<?php

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Store;
use App\Support\Money\Money;
use Illuminate\Support\Carbon;

use function Pest\Laravel\getJson;
use function Pest\Laravel\travelTo;

function dashboardOrder(Store $store, OrderStatus $status, int $total, string $placedAt, ?Product $product = null, int $quantity = 1): Order
{
    $order = Order::factory()->forStore($store)->create([
        'status' => $status,
        'subtotal' => Money::of($total, $store->currency),
        'shipping_total' => Money::of(0, $store->currency),
        'total' => Money::of($total, $store->currency),
        'placed_at' => Carbon::parse($placedAt),
    ]);

    if ($product !== null) {
        OrderItem::factory()->for($order)->create([
            'product_id' => $product->id,
            'name' => $product->name,
            'sku' => $product->sku,
            'unit_price' => Money::of(intdiv($total, $quantity), $store->currency),
            'quantity' => $quantity,
            'total' => Money::of($total, $store->currency),
        ]);
    }

    return $order;
}

it('summarises sales of all stores or the selected store', function () {
    travelTo(Carbon::parse('2026-12-03 12:00'));
    $main = Store::factory()->create();
    $niche = Store::factory()->create();
    $vase = Product::factory()->create(['name' => 'Wazon']);
    $lamp = Product::factory()->create(['name' => 'Lampa']);

    dashboardOrder($main, OrderStatus::Paid, 10000, '2026-12-03 09:00', $vase, 2);
    dashboardOrder($main, OrderStatus::Completed, 5000, '2026-12-01 10:00', $lamp, 1);
    dashboardOrder($main, OrderStatus::Pending, 7000, '2026-12-02 10:00', $lamp, 5);
    dashboardOrder($main, OrderStatus::Cancelled, 9000, '2026-12-02 11:00', $lamp, 9);
    dashboardOrder($niche, OrderStatus::Shipped, 3000, '2026-12-02 12:00', $lamp, 3);
    dashboardOrder($main, OrderStatus::Paid, 99999, '2026-11-01 10:00', $vase, 1);

    $all = getJson('/api/v1/admin/dashboard')->assertOk();

    $all->assertJsonPath('data.from', '2026-11-04')
        ->assertJsonPath('data.to', '2026-12-03')
        ->assertJsonPath('data.orders_count', 5)
        ->assertJsonPath('data.sales', [[
            'currency' => 'PLN',
            'revenue' => ['amount' => 18000, 'currency' => 'PLN'],
            'orders_count' => 3,
            'average_order_value' => ['amount' => 6000, 'currency' => 'PLN'],
        ]])
        ->assertJsonPath('data.orders_by_status', [
            'pending' => 1, 'paid' => 1, 'processing' => 0, 'shipped' => 1, 'completed' => 1, 'cancelled' => 1,
        ])
        ->assertJsonPath('data.top_products.0.name', 'Lampa')
        ->assertJsonPath('data.top_products.0.quantity', 4)
        ->assertJsonPath('data.top_products.1.name', 'Wazon')
        ->assertJsonPath('data.top_products.1.revenue', ['amount' => 10000, 'currency' => 'PLN'])
        ->assertJsonCount(30, 'data.daily')
        ->assertJsonPath('data.daily.0', ['date' => '2026-11-04', 'orders_count' => 0, 'revenue' => []])
        ->assertJsonPath('data.daily.28', ['date' => '2026-12-02', 'orders_count' => 3, 'revenue' => [['amount' => 3000, 'currency' => 'PLN']]])
        ->assertJsonPath('data.daily.29.revenue', [['amount' => 10000, 'currency' => 'PLN']]);

    getJson('/api/v1/admin/dashboard?days=7', ['X-Store-Id' => (string) $main->id])
        ->assertOk()
        ->assertJsonPath('data.orders_count', 4)
        ->assertJsonPath('data.sales.0.revenue.amount', 15000)
        ->assertJsonPath('data.orders_by_status.shipped', 0)
        ->assertJsonCount(7, 'data.daily');
});

it('keeps revenue in different currencies apart', function () {
    $main = Store::factory()->create();
    $euro = Store::factory()->create(['currency' => 'EUR']);
    dashboardOrder($main, OrderStatus::Paid, 1000, 'now');
    dashboardOrder($euro, OrderStatus::Paid, 500, 'now');

    getJson('/api/v1/admin/dashboard')
        ->assertOk()
        ->assertJsonPath('data.sales.*.revenue', [
            ['amount' => 500, 'currency' => 'EUR'],
            ['amount' => 1000, 'currency' => 'PLN'],
        ]);
});

it('validates the range', function (string $days) {
    getJson('/api/v1/admin/dashboard?days='.$days)->assertUnprocessable()->assertJsonValidationErrors('days');
})->with(['0', '366', 'week']);
