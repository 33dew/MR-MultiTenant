<?php

use App\Enums\ProductStatus;
use App\Models\Category;
use App\Models\Product;
use App\Models\Store;

use function Pest\Laravel\assertSoftDeleted;
use function Pest\Laravel\deleteJson;
use function Pest\Laravel\getJson;
use function Pest\Laravel\patchJson;
use function Pest\Laravel\postJson;

it('creates a product with stores and categories', function () {
    $main = Store::factory()->create();
    $niche = Store::factory()->create();
    $mainCategory = Category::factory()->for($main)->create();
    $nicheCategory = Category::factory()->for($niche)->create();

    $response = postJson('/api/v1/admin/products', [
        'name' => 'Smok przegubowy Ognik',
        'sku' => 'DRUK-SMOK-01',
        'price' => 8900,
        'status' => 'active',
        'stock_quantity' => null,
        'stores' => [
            ['id' => $main->id, 'position' => 3],
            ['id' => $niche->id, 'is_visible' => false],
        ],
        'category_ids' => [$mainCategory->id, $nicheCategory->id],
    ])->assertCreated();

    $response
        ->assertJsonPath('data.slug', 'smok-przegubowy-ognik')
        ->assertJsonPath('data.price', ['amount' => 8900, 'currency' => 'PLN'])
        ->assertJsonPath('data.availability', 'made_to_order')
        ->assertJsonPath('data.stores.*.id', [$main->id, $niche->id])
        ->assertJsonPath('data.stores.0.position', 3)
        ->assertJsonPath('data.stores.1.is_visible', false)
        ->assertJsonCount(2, 'data.categories');
});

it('validates the product payload', function (array $payload, string $field) {
    Product::factory()->create(['slug' => 'taken', 'sku' => 'TAKEN']);

    postJson('/api/v1/admin/products', [
        'name' => 'Produkt',
        'sku' => 'NEW-1',
        'price' => 1000,
        ...$payload,
    ])->assertUnprocessable()->assertJsonValidationErrors($field);
})->with([
    'taken slug' => [['slug' => 'taken'], 'slug'],
    'taken sku' => [['sku' => 'TAKEN'], 'sku'],
    'negative price' => [['price' => -1], 'price'],
    'fractional price' => [['price' => 10.5], 'price'],
    'unknown status' => [['status' => 'sold'], 'status'],
    'negative stock' => [['stock_quantity' => -1], 'stock_quantity'],
    'unknown store' => [['stores' => [['id' => 999999]]], 'stores.0.id'],
]);

it('rejects categories of stores the product is not assigned to', function () {
    $store = Store::factory()->create();
    $foreignCategory = Category::factory()->create();

    postJson('/api/v1/admin/products', [
        'name' => 'Produkt',
        'sku' => 'NEW-1',
        'price' => 1000,
        'stores' => [['id' => $store->id]],
        'category_ids' => [$foreignCategory->id],
    ])->assertUnprocessable()->assertJsonValidationErrors('category_ids');
});

it('detaches categories of a store the product is removed from', function () {
    $main = Store::factory()->create();
    $niche = Store::factory()->create();
    $mainCategory = Category::factory()->for($main)->create();
    $nicheCategory = Category::factory()->for($niche)->create();
    $product = Product::factory()->inStore($main)->inStore($niche)->hasAttached($mainCategory)->hasAttached($nicheCategory)->create();

    patchJson("/api/v1/admin/products/{$product->id}", ['stores' => [['id' => $main->id]]])
        ->assertOk()
        ->assertJsonPath('data.stores.*.id', [$main->id])
        ->assertJsonPath('data.categories.*.id', [$mainCategory->id]);
});

it('updates only the given fields', function () {
    $product = Product::factory()->priced(1000)->create(['name' => 'Stara nazwa', 'status' => ProductStatus::Draft]);

    patchJson("/api/v1/admin/products/{$product->id}", ['price' => 2500, 'status' => 'active'])
        ->assertOk()
        ->assertJsonPath('data.name', 'Stara nazwa')
        ->assertJsonPath('data.price.amount', 2500)
        ->assertJsonPath('data.status', 'active');
});

it('lists products of the selected store or of all stores', function () {
    $main = Store::factory()->create();
    $niche = Store::factory()->create();
    Product::factory()->inStore($main)->create(['sku' => 'MAIN']);
    Product::factory()->inStore($niche, visible: false)->draft()->create(['sku' => 'NICHE']);

    getJson('/api/v1/admin/products', ['X-Store-Id' => (string) $niche->id])
        ->assertOk()
        ->assertJsonPath('data.*.sku', ['NICHE']);

    getJson('/api/v1/admin/products')
        ->assertOk()
        ->assertJsonCount(2, 'data');
});

it('filters the admin listing by search and status', function () {
    Product::factory()->create(['sku' => 'DRAGON', 'name' => 'Smok', 'status' => ProductStatus::Active]);
    Product::factory()->create(['sku' => 'DRAGON-2', 'name' => 'Smok mały', 'status' => ProductStatus::Draft]);
    Product::factory()->create(['sku' => 'VASE', 'name' => 'Wazon', 'status' => ProductStatus::Active]);

    getJson('/api/v1/admin/products?search=smok&status=draft')
        ->assertOk()
        ->assertJsonPath('data.*.sku', ['DRAGON-2']);
});

it('shows categories from all stores even when a store is selected', function () {
    $main = Store::factory()->create();
    $niche = Store::factory()->create();
    $product = Product::factory()
        ->inStore($main)
        ->inStore($niche)
        ->hasAttached(Category::factory()->for($main))
        ->hasAttached(Category::factory()->for($niche))
        ->create();

    getJson("/api/v1/admin/products/{$product->id}", ['X-Store-Id' => (string) $main->id])
        ->assertOk()
        ->assertJsonCount(2, 'data.categories');
});

it('soft deletes a product', function () {
    $product = Product::factory()->create();

    deleteJson("/api/v1/admin/products/{$product->id}")->assertNoContent();

    assertSoftDeleted($product);
    getJson("/api/v1/admin/products/{$product->id}")->assertNotFound();
});

it('limits single product routes to the selected store', function () {
    $main = Store::factory()->create();
    $niche = Store::factory()->create();
    $product = Product::factory()->inStore($niche)->create();
    $header = ['X-Store-Id' => (string) $main->id];

    getJson("/api/v1/admin/products/{$product->id}", $header)->assertNotFound();
    patchJson("/api/v1/admin/products/{$product->id}", ['name' => 'Przejęty'], $header)->assertNotFound();
    deleteJson("/api/v1/admin/products/{$product->id}", [], $header)->assertNotFound();

    expect($product->refresh()->trashed())->toBeFalse();
    getJson("/api/v1/admin/products/{$product->id}", ['X-Store-Id' => (string) $niche->id])->assertOk();
});

it('answers 404 for malformed ids', function (string $path) {
    getJson("/api/v1/admin/{$path}")->assertNotFound();
})->with([
    'product' => 'products/abc',
    'product overflow' => 'products/99999999999999999999',
    'store' => 'stores/abc',
    'zero' => 'products/0',
]);
