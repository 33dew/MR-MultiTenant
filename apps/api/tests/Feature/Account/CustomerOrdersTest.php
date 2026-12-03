<?php

use App\Models\Customer;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Store;
use Illuminate\Database\Eloquent\Factories\Sequence;

use function Pest\Laravel\getJson;

it('lists only the orders of the customer in the current store', function () {
    $main = Store::factory()->withDomain('main.test')->create();
    $niche = Store::factory()->withDomain('niche.test')->create();
    $customer = Customer::factory()->create();
    $token = customerToken($customer);
    $own = Order::factory()->forStore($main)->create(['customer_id' => $customer->id, 'number' => 'DRUK-2026-000002']);
    OrderItem::factory()->for($own)->create(['name' => 'Wazon']);
    Order::factory()->forStore($niche)->create(['customer_id' => $customer->id, 'number' => 'ZAB-2026-000001']);
    Order::factory()->forStore($main)->create(['customer_id' => Customer::factory()->create()->id, 'number' => 'DRUK-2026-000001']);

    getJson('/api/v1/me/orders', storefront('main.test', $token))
        ->assertOk()
        ->assertJsonPath('data.*.number', ['DRUK-2026-000002'])
        ->assertJsonPath('data.0.items.0.name', 'Wazon');

    getJson('/api/v1/me/orders/DRUK-2026-000002', storefront('main.test', $token))->assertOk()->assertJsonPath('data.number', 'DRUK-2026-000002');
    getJson('/api/v1/me/orders/DRUK-2026-000001', storefront('main.test', $token))->assertNotFound();
    getJson('/api/v1/me/orders/ZAB-2026-000001', storefront('main.test', $token))->assertNotFound();
    getJson('/api/v1/me/orders/ZAB-2026-000001', storefront('niche.test', $token))->assertOk();
});

it('requires a customer token', function () {
    Store::factory()->withDomain('main.test')->create();

    getJson('/api/v1/me/orders', storefront('main.test'))->assertUnauthorized();
});

it('paginates the orders with a bounded page size', function () {
    $store = Store::factory()->withDomain('main.test')->create();
    $customer = Customer::factory()->create();
    $token = customerToken($customer);
    Order::factory()->count(3)->forStore($store)->sequence(fn (Sequence $sequence) => ['number' => sprintf('DRUK-2026-%06d', $sequence->index + 1)])->create(['customer_id' => $customer->id]);

    $next = getJson('/api/v1/me/orders?per_page=2', storefront('main.test', $token))
        ->assertOk()
        ->assertJsonCount(2, 'data')
        ->json('links.next');
    assert(is_string($next));

    getJson($next, storefront('main.test', $token))
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('meta.per_page', 2)
        ->assertJsonPath('meta.current_page', 2);

    getJson('/api/v1/me/orders', storefront('main.test', $token))->assertOk()->assertJsonPath('meta.per_page', 20);
    getJson('/api/v1/me/orders?per_page=101', storefront('main.test', $token))->assertUnprocessable()->assertJsonValidationErrors('per_page');
});
