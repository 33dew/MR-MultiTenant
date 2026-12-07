<?php

use App\Models\Category;
use App\Models\Product;
use App\Models\Store;
use App\Seo\CatalogueMapper;
use Illuminate\Support\Carbon;

use function Pest\Laravel\deleteJson;
use function Pest\Laravel\getJson;
use function Pest\Laravel\patchJson;

/** @return list<string> */
function mappedProductSlugs(string $host, int $page = 1): array
{
    /** @var list<string> $slugs */
    $slugs = getJson("/api/v1/sitemap/products/{$page}", storefront($host))->assertOk()->json('data.*.slug');

    return $slugs;
}

it('maps the categories and visible products of the store only', function () {
    Carbon::setTestNow('2026-12-01 10:00:00');
    $store = Store::factory()->withDomain('auto.test')->create();
    $other = Store::factory()->withDomain('druk.test')->create();
    $parent = Category::factory()->for($store)->create(['slug' => 'wnetrze', 'name' => 'Wnętrze', 'description' => "Uchwyty\n i  organizery."]);
    Category::factory()->childOf($parent)->create(['slug' => 'uchwyty', 'name' => 'Uchwyty']);
    Category::factory()->for($other)->create(['slug' => 'figurki']);

    Product::factory()->inStore($store, position: 2)->priced(4900)->create(['slug' => 'uchwyt', 'name' => 'Uchwyt', 'description' => str_repeat('Słowo ', 60), 'stock_quantity' => null, 'lead_time_days' => 3]);
    Product::factory()->inStore($store, position: 1)->create(['slug' => 'organizer', 'stock_quantity' => 4]);
    Product::factory()->inStore($store, visible: false)->create(['slug' => 'ukryty']);
    Product::factory()->draft()->inStore($store)->create(['slug' => 'szkic']);
    Product::factory()->inStore($other)->create(['slug' => 'smok']);
    Carbon::setTestNow();

    getJson('/api/v1/sitemap', storefront('auto.test'))
        ->assertOk()
        ->assertJsonPath('data.categories.*.slug', ['uchwyty', 'wnetrze'])
        ->assertJsonPath('data.categories.1.description', 'Uchwyty i organizery.')
        ->assertJsonPath('data.categories.0.parent_slug', 'wnetrze')
        ->assertJsonPath('data.products', ['total' => 2, 'made_to_order' => 1, 'per_page' => 5000, 'last_page' => 1])
        ->assertJsonPath('data.updated_at', '2026-12-01T10:00:00+00:00');

    $response = getJson('/api/v1/sitemap/products/1', storefront('auto.test'))->assertOk();

    expect($response->json('data.*.slug'))->toBe(['organizer', 'uchwyt']);

    $response
        ->assertJsonPath('data.1.price', ['amount' => 4900, 'currency' => 'PLN'])
        ->assertJsonPath('data.1.availability', 'made_to_order')
        ->assertJsonPath('data.1.lead_time_days', 3)
        ->assertJsonPath('data.1.updated_at', '2026-12-01T10:00:00+00:00');

    /** @var string $summary */
    $summary = $response->json('data.1.summary');

    expect(mb_strlen($summary))->toBeLessThanOrEqual(CatalogueMapper::SUMMARY_LENGTH + 1);
});

it('splits the products into pages', function () {
    config(['shop.seo.sitemap_page_size' => 2]);
    $store = Store::factory()->withDomain('auto.test')->create();

    foreach (['a', 'b', 'c'] as $position => $slug) {
        Product::factory()->inStore($store, position: $position)->create(['slug' => $slug, 'stock_quantity' => 1]);
    }

    getJson('/api/v1/sitemap', storefront('auto.test'))
        ->assertJsonPath('data.products', ['total' => 3, 'made_to_order' => 0, 'per_page' => 2, 'last_page' => 2]);

    expect(mappedProductSlugs('auto.test'))->toBe(['a', 'b'])
        ->and(mappedProductSlugs('auto.test', 2))->toBe(['c']);

    getJson('/api/v1/sitemap/products/3', storefront('auto.test'))->assertNotFound();
    getJson('/api/v1/sitemap/products/0', storefront('auto.test'))->assertNotFound();
});

it('serves an empty first page of a store without products', function () {
    Store::factory()->withDomain('auto.test')->create();

    getJson('/api/v1/sitemap', storefront('auto.test'))
        ->assertJsonPath('data.products', ['total' => 0, 'made_to_order' => 0, 'per_page' => 5000, 'last_page' => 1])
        ->assertJsonPath('data.updated_at', null);

    expect(mappedProductSlugs('auto.test'))->toBe([]);
});

it('hides the map of a store that is not indexed', function () {
    $store = Store::factory()->withDomain('auto.test')->create();
    $store->seoSettings()->create(['is_indexable' => false]);

    getJson('/api/v1/sitemap', storefront('auto.test'))->assertNotFound();
    getJson('/api/v1/sitemap/products/1', storefront('auto.test'))->assertNotFound();
});

it('drops a product from the map as soon as it is hidden, archived or deleted', function () {
    actingAsAdmin();
    $store = Store::factory()->withDomain('auto.test')->create();
    $hidden = Product::factory()->inStore($store, position: 1)->create(['slug' => 'ukryty']);
    $archived = Product::factory()->inStore($store, position: 2)->create(['slug' => 'archiwalny']);
    $deleted = Product::factory()->inStore($store, position: 3)->create(['slug' => 'usuniety']);
    Product::factory()->inStore($store, position: 4)->create(['slug' => 'zostaje']);

    expect(mappedProductSlugs('auto.test'))->toBe(['ukryty', 'archiwalny', 'usuniety', 'zostaje']);

    patchJson("/api/v1/admin/products/{$hidden->id}", ['stores' => [['id' => $store->id, 'is_visible' => false]]])->assertOk();
    patchJson("/api/v1/admin/products/{$archived->id}", ['status' => 'archived'])->assertOk();
    deleteJson("/api/v1/admin/products/{$deleted->id}")->assertNoContent();

    expect(mappedProductSlugs('auto.test'))->toBe(['zostaje']);
    getJson('/api/v1/sitemap', storefront('auto.test'))->assertJsonPath('data.products.total', 1);
});

it('refreshes the categories of the map after a category changes', function () {
    actingAsAdmin();
    $store = Store::factory()->withDomain('auto.test')->create();
    $category = Category::factory()->for($store)->create(['slug' => 'stara']);

    getJson('/api/v1/sitemap', storefront('auto.test'))->assertJsonPath('data.categories.*.slug', ['stara']);

    patchJson("/api/v1/admin/categories/{$category->id}", ['slug' => 'nowa'], ['X-Store-Id' => (string) $store->id])->assertOk();

    getJson('/api/v1/sitemap', storefront('auto.test'))->assertJsonPath('data.categories.*.slug', ['nowa']);
});

it('keeps serving the cached map while nothing in the catalogue changes', function () {
    $store = Store::factory()->withDomain('auto.test')->create();
    Product::factory()->inStore($store)->create(['slug' => 'pierwszy']);

    expect(mappedProductSlugs('auto.test'))->toBe(['pierwszy']);

    Product::query()->update(['slug' => 'zmieniony-poza-modelem']);

    expect(mappedProductSlugs('auto.test'))->toBe(['pierwszy']);

    app(CatalogueMapper::class)->invalidate();

    expect(mappedProductSlugs('auto.test'))->toBe(['zmieniony-poza-modelem']);
});
