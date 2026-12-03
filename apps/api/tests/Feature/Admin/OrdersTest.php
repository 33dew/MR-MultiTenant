<?php

use App\Enums\OrderStatus;
use App\Models\Customer;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Store;
use Illuminate\Support\Carbon;

use function Pest\Laravel\getJson;
use function Pest\Laravel\patchJson;

/** @param  array<string, mixed>  $attributes */
function adminOrder(Store $store, array $attributes = []): Order
{
    return Order::factory()->forStore($store)->create($attributes);
}

it('lists orders of all stores or of the selected store', function () {
    $main = Store::factory()->create();
    $niche = Store::factory()->create();
    $mainOrder = adminOrder($main, ['placed_at' => now()->subDay()]);
    $nicheOrder = adminOrder($niche);

    getJson('/api/v1/admin/orders')
        ->assertOk()
        ->assertJsonPath('data.*.id', [$nicheOrder->id, $mainOrder->id]);
    getJson('/api/v1/admin/orders', ['X-Store-Id' => (string) $main->id])
        ->assertOk()
        ->assertJsonPath('data.*.id', [$mainOrder->id]);
});

it('filters orders by status, dates, customer and search', function () {
    $store = Store::factory()->create();
    $customer = Customer::factory()->create();
    $paid = adminOrder($store, ['status' => OrderStatus::Paid, 'number' => 'DRUK-2026-000001', 'placed_at' => Carbon::parse('2026-11-10 12:00')]);
    $pending = adminOrder($store, ['email' => 'ewa@example.com', 'placed_at' => Carbon::parse('2026-11-20 08:00'), 'customer_id' => $customer->id]);

    $ids = fn (array $query): mixed => getJson('/api/v1/admin/orders?'.http_build_query($query))->assertOk()->json('data.*.id');

    expect($ids(['status' => 'paid']))->toBe([$paid->id])
        ->and($ids(['date_from' => '2026-11-15']))->toBe([$pending->id])
        ->and($ids(['date_to' => '2026-11-10']))->toBe([$paid->id])
        ->and($ids(['search' => '000001']))->toBe([$paid->id])
        ->and($ids(['search' => 'EWA@']))->toBe([$pending->id])
        ->and($ids(['search' => '%']))->toBe([])
        ->and($ids(['customer_id' => $customer->id]))->toBe([$pending->id]);

    getJson('/api/v1/admin/orders?status=lost')->assertUnprocessable()->assertJsonValidationErrors('status');
    getJson('/api/v1/admin/orders?date_from=2026-11-20&date_to=2026-11-01')->assertUnprocessable()->assertJsonValidationErrors('date_to');
});

it('shows an order with its items, store and customer', function () {
    $store = Store::factory()->create(['name' => 'Druk 3D']);
    $customer = Customer::factory()->create(['first_name' => 'Jan', 'last_name' => 'Kowalski']);
    $order = adminOrder($store, ['customer_id' => $customer->id]);
    OrderItem::factory()->for($order)->create(['name' => 'Wazon']);

    getJson("/api/v1/admin/orders/{$order->id}")
        ->assertOk()
        ->assertJsonPath('data.store.name', 'Druk 3D')
        ->assertJsonPath('data.customer.name', 'Jan Kowalski')
        ->assertJsonPath('data.items.0.name', 'Wazon')
        ->assertJsonPath('data.allowed_transitions', ['paid', 'cancelled']);
});

it('does not show an order of another store than the selected one', function () {
    $order = adminOrder(Store::factory()->create());

    getJson("/api/v1/admin/orders/{$order->id}", ['X-Store-Id' => (string) Store::factory()->create()->id])->assertNotFound();
    patchJson("/api/v1/admin/orders/{$order->id}/status", ['status' => 'paid'], ['X-Store-Id' => (string) Store::factory()->create()->id])->assertNotFound();
});

it('moves an order through its statuses', function () {
    $order = adminOrder(Store::factory()->create());

    patchJson("/api/v1/admin/orders/{$order->id}/status", ['status' => 'paid'])
        ->assertOk()
        ->assertJsonPath('data.status', 'paid')
        ->assertJsonPath('data.allowed_transitions', ['processing', 'cancelled']);

    expect($order->refresh()->paid_at)->not->toBeNull();

    patchJson("/api/v1/admin/orders/{$order->id}/status", ['status' => 'processing'])->assertOk();
    patchJson("/api/v1/admin/orders/{$order->id}/status", ['status' => 'shipped'])->assertOk();
    patchJson("/api/v1/admin/orders/{$order->id}/status", ['status' => 'completed'])->assertOk()->assertJsonPath('data.allowed_transitions', []);
});

it('rejects an invalid transition with 409', function (OrderStatus $from, string $to) {
    $order = adminOrder(Store::factory()->create(), ['status' => $from]);

    patchJson("/api/v1/admin/orders/{$order->id}/status", ['status' => $to])
        ->assertConflict()
        ->assertJsonPath('message', "Nie można zmienić statusu zamówienia z „{$from->value}” na „{$to}”.");

    expect($order->refresh()->status)->toBe($from);
})->with([
    'skipping payment' => [OrderStatus::Pending, 'shipped'],
    'back to pending' => [OrderStatus::Paid, 'pending'],
    'cancel shipped' => [OrderStatus::Shipped, 'cancelled'],
    'revive cancelled' => [OrderStatus::Cancelled, 'paid'],
    'same status' => [OrderStatus::Paid, 'paid'],
]);

it('validates the status', function () {
    $order = adminOrder(Store::factory()->create());

    patchJson("/api/v1/admin/orders/{$order->id}/status", ['status' => 'lost'])->assertUnprocessable()->assertJsonValidationErrors('status');
});

it('returns reserved stock when an order is cancelled', function () {
    $store = Store::factory()->create();
    $tracked = Product::factory()->create(['stock_quantity' => 3]);
    $madeToOrder = Product::factory()->create(['stock_quantity' => null]);
    $deleted = Product::factory()->create(['stock_quantity' => 0]);
    $order = adminOrder($store, ['status' => OrderStatus::Paid]);
    OrderItem::factory()->for($order)->create(['product_id' => $tracked->id, 'quantity' => 2, 'stock_reserved' => true]);
    OrderItem::factory()->for($order)->create(['product_id' => $madeToOrder->id, 'quantity' => 5, 'stock_reserved' => false]);
    OrderItem::factory()->for($order)->create(['product_id' => $deleted->id, 'quantity' => 1, 'stock_reserved' => true]);
    $deleted->delete();

    patchJson("/api/v1/admin/orders/{$order->id}/status", ['status' => 'cancelled'])->assertOk();

    expect($tracked->refresh()->stock_quantity)->toBe(5)
        ->and($madeToOrder->refresh()->stock_quantity)->toBeNull()
        ->and(Product::withTrashed()->findOrFail($deleted->id)->stock_quantity)->toBe(1)
        ->and($order->items()->where('stock_reserved', true)->exists())->toBeFalse();
});

it('does not return stock for an item that never reserved it', function () {
    $product = Product::factory()->create(['stock_quantity' => 4]);
    $order = adminOrder(Store::factory()->create());
    OrderItem::factory()->for($order)->create(['product_id' => $product->id, 'quantity' => 2, 'stock_reserved' => false]);

    patchJson("/api/v1/admin/orders/{$order->id}/status", ['status' => 'cancelled'])->assertOk();

    expect($product->refresh()->stock_quantity)->toBe(4);
});

it('responds with 404 for malformed order ids', function () {
    getJson('/api/v1/admin/orders/abc')->assertNotFound();
    getJson('/api/v1/admin/orders/0')->assertNotFound();
});
