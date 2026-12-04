<?php

use App\Enums\ThemePreset;
use App\Models\Order;
use App\Models\Store;
use App\Models\StoreDomain;

use function Pest\Laravel\assertDatabaseHas;
use function Pest\Laravel\assertDatabaseMissing;
use function Pest\Laravel\deleteJson;
use function Pest\Laravel\getJson;
use function Pest\Laravel\patchJson;
use function Pest\Laravel\postJson;

/**
 * @param  array<string, mixed>  $overrides
 * @return array<string, mixed>
 */
function storePayload(array $overrides = []): array
{
    return [
        'slug' => 'nowy-sklep',
        'name' => 'Nowy sklep',
        'order_number_prefix' => 'NOWY',
        'theme' => ['accent' => '#0F5FA8'],
        'domains' => [['host' => 'Nowy.Multitenant.localhost:8080', 'is_primary' => true]],
        ...$overrides,
    ];
}

it('lists stores with their domains, primary first', function () {
    Store::factory()->withDomain('b.test')->create(['name' => 'B']);
    Store::factory()->primary()->withDomain('z.test')->create(['name' => 'Z']);

    getJson('/api/v1/admin/stores')
        ->assertOk()
        ->assertJsonPath('data.*.name', ['Z', 'B'])
        ->assertJsonPath('data.0.domains.0.host', 'z.test');
});

it('creates a store with normalised domains and theme', function () {
    Store::factory()->primary()->create();

    postJson('/api/v1/admin/stores', storePayload())
        ->assertCreated()
        ->assertJsonPath('data.slug', 'nowy-sklep')
        ->assertJsonPath('data.is_primary', false)
        ->assertJsonPath('data.theme', ['accent' => '#0f5fa8', 'accent_dark' => null, 'preset' => 'druk'])
        ->assertJsonPath('data.domains.0.host', 'nowy.multitenant.localhost');
});

it('makes the first store primary', function () {
    postJson('/api/v1/admin/stores', storePayload(['is_primary' => false]))
        ->assertCreated()
        ->assertJsonPath('data.is_primary', true);
});

it('validates the store payload', function (array $overrides, string $field) {
    /** @var array<string, mixed> $overrides */
    Store::factory()->withDomain('taken.test')->create(['slug' => 'taken', 'order_number_prefix' => 'TAKEN']);

    postJson('/api/v1/admin/stores', storePayload($overrides))
        ->assertUnprocessable()
        ->assertJsonValidationErrors($field);
})->with([
    'short accent' => [['theme' => ['accent' => '#fff']], 'theme.accent'],
    'named accent' => [['theme' => ['accent' => 'orange']], 'theme.accent'],
    'invalid dark accent' => [['theme' => ['accent_dark' => 'rgb(0,0,0)']], 'theme.accent_dark'],
    'unknown theme key' => [['theme' => ['font' => 'Inter']], 'theme'],
    'unknown preset' => [['theme' => ['preset' => 'retro']], 'theme.preset'],
    'empty preset' => [['theme' => ['preset' => null]], 'theme.preset'],
    'taken slug' => [['slug' => 'taken'], 'slug'],
    'taken prefix' => [['order_number_prefix' => 'TAKEN'], 'order_number_prefix'],
    'lowercase prefix' => [['order_number_prefix' => 'nowy'], 'order_number_prefix'],
    'taken host' => [['domains' => [['host' => 'TAKEN.test', 'is_primary' => true]]], 'domains.0.host'],
    'invalid host' => [['domains' => [['host' => 'not a host', 'is_primary' => true]]], 'domains.0.host'],
    'no primary domain' => [['domains' => [['host' => 'a.test'], ['host' => 'b.test']]], 'domains'],
    'two primary domains' => [['domains' => [['host' => 'a.test', 'is_primary' => true], ['host' => 'b.test', 'is_primary' => true]]], 'domains'],
    'no domains' => [['domains' => []], 'domains'],
]);

it('updates a store, keeping its own hosts and other theme values', function () {
    $store = Store::factory()->withDomain('shop.test')->create([
        'theme' => ['accent' => '#000000', 'logo_path' => 'logos/shop.svg'],
    ]);

    patchJson("/api/v1/admin/stores/{$store->id}", [
        'name' => 'Zmieniony',
        'theme' => ['accent_dark' => '#FF7A33'],
        'domains' => [
            ['host' => 'shop.test', 'is_primary' => false],
            ['host' => 'www.shop.test', 'is_primary' => true],
        ],
    ])
        ->assertOk()
        ->assertJsonPath('data.name', 'Zmieniony')
        ->assertJsonPath('data.theme', ['accent' => '#000000', 'accent_dark' => '#ff7a33', 'preset' => 'druk'])
        ->assertJsonPath('data.logo_url', $store->logoUrl())
        ->assertJsonCount(2, 'data.domains');

    assertDatabaseHas('store_domains', ['store_id' => $store->id, 'host' => 'www.shop.test', 'is_primary' => true]);
    assertDatabaseHas('store_domains', ['store_id' => $store->id, 'host' => 'shop.test', 'is_primary' => false]);
});

it('removes domains left out of an update', function () {
    $store = Store::factory()->withDomain('old.test')->create();

    patchJson("/api/v1/admin/stores/{$store->id}", ['domains' => [['host' => 'new.test', 'is_primary' => true]]])->assertOk();

    expect($store->domains()->pluck('host')->all())->toBe(['new.test']);
});

it('moves the primary flag from the previous primary store', function () {
    $previous = Store::factory()->primary()->create();
    $next = Store::factory()->create();

    patchJson("/api/v1/admin/stores/{$next->id}", ['is_primary' => true])
        ->assertOk()
        ->assertJsonPath('data.is_primary', true);

    expect($previous->refresh()->is_primary)->toBeFalse()
        ->and(Store::query()->where('is_primary', true)->count())->toBe(1);
});

it('refuses to leave the shop without a primary store', function (array $payload) {
    $primary = Store::factory()->primary()->create();

    patchJson("/api/v1/admin/stores/{$primary->id}", $payload)->assertConflict();

    $primary->refresh();

    expect($primary->is_primary)->toBeTrue()
        ->and($primary->is_active)->toBeTrue();
})->with([
    'demotion' => [['is_primary' => false]],
    'deactivation' => [['is_active' => false]],
]);

it('refuses to make an inactive store primary', function () {
    Store::factory()->primary()->create();
    $inactive = Store::factory()->inactive()->create();

    patchJson("/api/v1/admin/stores/{$inactive->id}", ['is_primary' => true])->assertConflict();
});

it('refuses to delete the primary store', function () {
    $primary = Store::factory()->primary()->create();

    deleteJson("/api/v1/admin/stores/{$primary->id}")->assertConflict()->assertJsonPath('reason', 'primary_store_required');

    assertDatabaseHas('stores', ['id' => $primary->id]);
});

it('refuses to delete a store with orders', function () {
    Store::factory()->primary()->create();
    $store = Store::factory()->create();
    Order::factory()->forStore($store)->create();

    deleteJson("/api/v1/admin/stores/{$store->id}")
        ->assertConflict()
        ->assertJsonPath('message', 'Nie można usunąć sklepu, który ma zamówienia. Zamiast tego go wyłącz.');

    assertDatabaseHas('stores', ['id' => $store->id]);
});

it('keeps the order number prefix once the store has orders', function () {
    Store::factory()->primary()->create();
    $store = Store::factory()->create(['order_number_prefix' => 'AUTO']);
    $fresh = Store::factory()->create(['order_number_prefix' => 'NEW']);
    Order::factory()->forStore($store)->create();

    patchJson("/api/v1/admin/stores/{$store->id}", ['order_number_prefix' => 'CAR'])
        ->assertConflict()
        ->assertJsonPath('message', 'Nie można zmienić prefiksu numerów zamówień sklepu, który ma już zamówienia.');
    patchJson("/api/v1/admin/stores/{$store->id}", ['order_number_prefix' => 'AUTO', 'name' => 'Auto'])->assertOk();
    patchJson("/api/v1/admin/stores/{$fresh->id}", ['order_number_prefix' => 'FRESH'])->assertOk();

    expect($store->refresh()->order_number_prefix)->toBe('AUTO');
});

it('rejects a violet or lavender accent', function (string $key) {
    $store = Store::factory()->primary()->create();

    patchJson("/api/v1/admin/stores/{$store->id}", ['theme' => [$key => '#7c3aed']])
        ->assertUnprocessable()
        ->assertJsonValidationErrors("theme.{$key}");
    patchJson("/api/v1/admin/stores/{$store->id}", ['theme' => [$key => '#c2410c']])->assertOk();
})->with(['accent', 'accent_dark']);

it('changes the theme preset without touching the accent colours', function () {
    $store = Store::factory()->primary()->create(['theme' => ['accent' => '#0f5fa8', 'accent_dark' => '#5aa5e8']]);

    patchJson("/api/v1/admin/stores/{$store->id}", ['theme' => ['preset' => 'Auto']])
        ->assertOk()
        ->assertJsonPath('data.theme', ['accent' => '#0f5fa8', 'accent_dark' => '#5aa5e8', 'preset' => 'auto']);

    expect($store->refresh()->themePreset())->toBe(ThemePreset::Auto);
});

it('accepts only the currency products are priced in', function () {
    patchJson('/api/v1/admin/stores/'.Store::factory()->primary()->create()->id, ['currency' => 'EUR'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('currency');
});

it('deletes a store with its domains', function () {
    Store::factory()->primary()->create();
    $store = Store::factory()->withDomain('gone.test')->create();

    deleteJson("/api/v1/admin/stores/{$store->id}")->assertNoContent();

    assertDatabaseMissing('stores', ['id' => $store->id]);
    expect(StoreDomain::query()->where('host', 'gone.test')->exists())->toBeFalse();
});
