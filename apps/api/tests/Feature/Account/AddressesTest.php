<?php

use App\Models\Address;
use App\Models\Customer;
use App\Models\Store;

use function Pest\Laravel\deleteJson;
use function Pest\Laravel\getJson;
use function Pest\Laravel\patchJson;
use function Pest\Laravel\postJson;

beforeEach(function () {
    Store::factory()->withDomain('main.test')->create();
});

/** @return array<string, string> */
function addressPayload(string $city = 'Gdańsk'): array
{
    return ['full_name' => 'Anna Nowak', 'street' => 'ul. Długa 5', 'city' => $city, 'postal_code' => '80-001'];
}

/** @return list<bool> */
function defaultFlags(Customer $customer): array
{
    return array_values($customer->addresses()->orderBy('id')->pluck('is_default')->map(fn (mixed $flag): bool => (bool) $flag)->all());
}

it('requires a customer token', function () {
    getJson('/api/v1/me/addresses', storefront('main.test'))->assertUnauthorized();
});

it('makes the first address the default and switches the default on request', function () {
    $customer = Customer::factory()->create();
    $token = customerToken($customer);

    $first = postJson('/api/v1/me/addresses', addressPayload(), storefront('main.test', $token))
        ->assertCreated()
        ->assertJsonPath('data.is_default', true)
        ->assertJsonPath('data.country_code', 'PL')
        ->json('data.id');
    assert(is_int($first));
    postJson('/api/v1/me/addresses', addressPayload('Kraków'), storefront('main.test', $token))
        ->assertCreated()
        ->assertJsonPath('data.is_default', false);
    $third = postJson('/api/v1/me/addresses', [...addressPayload('Poznań'), 'is_default' => true], storefront('main.test', $token))
        ->assertCreated()
        ->json('data.id');

    expect(defaultFlags($customer))->toBe([false, false, true]);

    patchJson("/api/v1/me/addresses/{$first}", ['is_default' => true, 'city' => 'Sopot'], storefront('main.test', $token))
        ->assertOk()
        ->assertJsonPath('data.city', 'Sopot');

    expect(defaultFlags($customer))->toBe([true, false, false]);

    getJson('/api/v1/me/addresses', storefront('main.test', $token))
        ->assertOk()
        ->assertJsonPath('data.0.id', $first)
        ->assertJsonCount(3, 'data');

    expect($third)->toBeInt();
});

it('does not unset the default address without choosing another', function () {
    $customer = Customer::factory()->create();
    $address = Address::factory()->for($customer)->create(['is_default' => true]);

    patchJson("/api/v1/me/addresses/{$address->id}", ['is_default' => false], storefront('main.test', customerToken($customer)))
        ->assertUnprocessable()
        ->assertJsonValidationErrors('is_default');
});

it('promotes another address when the default one is deleted', function () {
    $customer = Customer::factory()->create();
    $default = Address::factory()->for($customer)->create(['is_default' => true]);
    $other = Address::factory()->for($customer)->create();

    deleteJson("/api/v1/me/addresses/{$default->id}", [], storefront('main.test', customerToken($customer)))->assertNoContent();

    expect($other->refresh()->is_default)->toBeTrue();
});

it('does not reach addresses of another customer', function () {
    $foreign = Address::factory()->create(['city' => 'Kraków']);
    $token = customerToken(Customer::factory()->create());

    patchJson("/api/v1/me/addresses/{$foreign->id}", ['city' => 'Sopot'], storefront('main.test', $token))->assertNotFound();
    deleteJson("/api/v1/me/addresses/{$foreign->id}", [], storefront('main.test', $token))->assertNotFound();

    expect($foreign->refresh()->city)->toBe('Kraków');
});

it('validates addresses', function () {
    $token = customerToken(Customer::factory()->create());

    postJson('/api/v1/me/addresses', ['country_code' => 'pol'], storefront('main.test', $token))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['full_name', 'street', 'city', 'postal_code', 'country_code']);
});

it('reads the default flag only from the request body', function () {
    $customer = Customer::factory()->create();
    Address::factory()->for($customer)->create(['is_default' => true]);
    $other = Address::factory()->for($customer)->create();

    patchJson("/api/v1/me/addresses/{$other->id}?is_default=1", ['city' => 'Sopot'], storefront('main.test', customerToken($customer)))->assertOk();

    expect(defaultFlags($customer))->toBe([true, false]);
});
