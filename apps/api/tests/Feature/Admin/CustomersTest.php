<?php

use App\Models\Address;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Store;

use function Pest\Laravel\getJson;

it('lists customers with their order counts', function () {
    $main = Store::factory()->create();
    $niche = Store::factory()->create();
    $buyer = Customer::factory()->create(['email' => 'buyer@example.com']);
    $registered = Customer::factory()->create(['email' => 'registered@example.com', 'registered_store_id' => $niche->id]);
    Order::factory()->forStore($main)->count(2)->create(['customer_id' => $buyer->id]);
    Order::factory()->forStore($niche)->create(['customer_id' => $buyer->id]);

    getJson('/api/v1/admin/customers')
        ->assertOk()
        ->assertJsonPath('data.*.email', ['registered@example.com', 'buyer@example.com'])
        ->assertJsonPath('data.1.orders_count', 3);

    getJson('/api/v1/admin/customers', ['X-Store-Id' => (string) $main->id])
        ->assertOk()
        ->assertJsonPath('data.*.email', ['buyer@example.com'])
        ->assertJsonPath('data.0.orders_count', 2);

    getJson('/api/v1/admin/customers', ['X-Store-Id' => (string) $niche->id])
        ->assertOk()
        ->assertJsonPath('data.*.email', ['registered@example.com', 'buyer@example.com'])
        ->assertJsonPath('data.0.registered_store.id', $niche->id);

    expect($registered->id)->toBeInt();
});

it('searches customers by email and name', function () {
    Customer::factory()->create(['email' => 'jan@example.com', 'first_name' => 'Jan', 'last_name' => 'Nowak']);
    Customer::factory()->create(['email' => 'ewa@example.com', 'first_name' => 'Ewa', 'last_name' => 'Kowalska']);

    getJson('/api/v1/admin/customers?search=kowal')->assertOk()->assertJsonPath('data.*.email', ['ewa@example.com']);
    getJson('/api/v1/admin/customers?search=JAN@')->assertOk()->assertJsonPath('data.*.email', ['jan@example.com']);
});

it('shows a customer with addresses and orders of the selected store', function () {
    $main = Store::factory()->create();
    $niche = Store::factory()->create();
    $customer = Customer::factory()->create();
    Address::factory()->for($customer)->create(['is_default' => true, 'city' => 'Kraków']);
    $mainOrder = Order::factory()->forStore($main)->create(['customer_id' => $customer->id]);
    Order::factory()->forStore($niche)->create(['customer_id' => $customer->id]);

    getJson("/api/v1/admin/customers/{$customer->id}")
        ->assertOk()
        ->assertJsonPath('data.addresses.0.city', 'Kraków')
        ->assertJsonPath('data.orders_count', 2)
        ->assertJsonCount(2, 'data.orders');

    getJson("/api/v1/admin/customers/{$customer->id}", ['X-Store-Id' => (string) $main->id])
        ->assertOk()
        ->assertJsonPath('data.orders_count', 1)
        ->assertJsonPath('data.orders.*.id', [$mainOrder->id]);
});
