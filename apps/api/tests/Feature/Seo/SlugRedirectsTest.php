<?php

use App\Models\Category;
use App\Models\CategorySlugRedirect;
use App\Models\Product;
use App\Models\ProductSlugRedirect;
use App\Models\Store;

use function Pest\Laravel\assertDatabaseMissing;
use function Pest\Laravel\getJson;
use function Pest\Laravel\patchJson;
use function Pest\Laravel\postJson;

it('redirects old product slugs to the current one, also after several renames', function () {
    actingAsAdmin();
    $store = Store::factory()->withDomain('shop.test')->create();
    $product = Product::factory()->inStore($store)->create(['slug' => 'smok']);

    patchJson("/api/v1/admin/products/{$product->id}", ['slug' => 'smok-ognik'])->assertOk();
    patchJson("/api/v1/admin/products/{$product->id}", ['slug' => 'smok-ognik-xl'])->assertOk();

    foreach (['smok', 'smok-ognik'] as $old) {
        getJson("/api/v1/redirects/products/{$old}", storefront('shop.test'))
            ->assertOk()
            ->assertExactJson(['data' => ['slug' => 'smok-ognik-xl']]);
    }

    getJson('/api/v1/products/smok', storefront('shop.test'))->assertNotFound();
    getJson('/api/v1/redirects/products/unknown', storefront('shop.test'))->assertNotFound();
});

it('forgets a redirect when its slug is taken again', function () {
    actingAsAdmin();
    $product = Product::factory()->create(['slug' => 'stary']);

    patchJson("/api/v1/admin/products/{$product->id}", ['slug' => 'nowy'])->assertOk();
    expect(ProductSlugRedirect::query()->where('slug', 'stary')->exists())->toBeTrue();

    patchJson("/api/v1/admin/products/{$product->id}", ['slug' => 'stary'])->assertOk();

    assertDatabaseMissing('product_slug_redirects', ['slug' => 'stary']);
    expect(ProductSlugRedirect::query()->where('slug', 'nowy')->value('product_id'))->toBe($product->id);
});

it('does not redirect to a product the store does not show', function () {
    actingAsAdmin();
    Store::factory()->withDomain('shop.test')->create();
    $product = Product::factory()->create(['slug' => 'stary']);

    patchJson("/api/v1/admin/products/{$product->id}", ['slug' => 'nowy'])->assertOk();

    getJson('/api/v1/redirects/products/stary', storefront('shop.test'))->assertNotFound();
});

it('redirects old category slugs within the store only', function () {
    actingAsAdmin();
    $store = Store::factory()->withDomain('shop.test')->create();
    Store::factory()->withDomain('other.test')->create();
    $category = Category::factory()->for($store)->create(['slug' => 'lampki']);

    patchJson("/api/v1/admin/categories/{$category->id}", ['slug' => 'lampy'], ['X-Store-Id' => (string) $store->id])->assertOk();

    getJson('/api/v1/redirects/categories/lampki', storefront('shop.test'))
        ->assertOk()
        ->assertJsonPath('data.slug', 'lampy');
    getJson('/api/v1/redirects/categories/lampki', storefront('other.test'))->assertNotFound();

    expect(CategorySlugRedirect::query()->withoutGlobalScopes()->where('slug', 'lampki')->value('store_id'))->toBe($store->id);
});

it('keeps a former product slug for its product', function () {
    actingAsAdmin();
    $store = Store::factory()->withDomain('shop.test')->create();
    $product = Product::factory()->inStore($store)->create(['slug' => 'stary']);
    patchJson("/api/v1/admin/products/{$product->id}", ['slug' => 'nowy'])->assertOk();
    $other = Product::factory()->create(['slug' => 'inny']);

    postJson('/api/v1/admin/products', ['name' => 'Stary', 'sku' => 'NEW-1', 'price' => 1000])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('slug');
    patchJson("/api/v1/admin/products/{$other->id}", ['slug' => 'stary'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('slug');

    getJson('/api/v1/redirects/products/stary', storefront('shop.test'))
        ->assertOk()
        ->assertExactJson(['data' => ['slug' => 'nowy']]);
});

it('keeps a former category slug for its category in the store only', function () {
    actingAsAdmin();
    $store = Store::factory()->withDomain('shop.test')->create();
    $other = Store::factory()->create();
    $category = Category::factory()->for($store)->create(['slug' => 'lampki']);
    $headers = ['X-Store-Id' => (string) $store->id];
    patchJson("/api/v1/admin/categories/{$category->id}", ['slug' => 'lampy'], $headers)->assertOk();

    postJson('/api/v1/admin/categories', ['name' => 'Lampki'], $headers)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('slug');
    postJson('/api/v1/admin/categories', ['name' => 'Lampki'], ['X-Store-Id' => (string) $other->id])
        ->assertCreated();

    getJson('/api/v1/redirects/categories/lampki', storefront('shop.test'))
        ->assertExactJson(['data' => ['slug' => 'lampy']]);
});
