<?php

use App\Models\Category;
use App\Models\Product;
use App\Models\Store;
use Illuminate\Testing\TestResponse;
use Symfony\Component\HttpFoundation\Response;

use function Pest\Laravel\getJson;

/**
 * @param  array<string, mixed>  $query
 * @return TestResponse<Response>
 */
function filteredListing(array $query = []): TestResponse
{
    return getJson('/api/v1/products?'.http_build_query($query), ['X-Store-Domain' => 'shop.test'])->assertOk();
}

/**
 * @param  array<string, mixed>  $query
 * @return list<string>
 */
function filteredSlugs(array $query = []): array
{
    /** @var list<string> $slugs */
    $slugs = filteredListing($query)->json('data.*.slug');

    return $slugs;
}

/**
 * @param  array<string, mixed>  $query
 * @return array<string, int>
 */
function categoryCounts(array $query = []): array
{
    /** @var list<array{slug: string, count: int}> $rows */
    $rows = filteredListing($query)->json('meta.facets.categories');

    return array_column($rows, 'count', 'slug');
}

beforeEach(function () {
    $store = Store::factory()->withDomain('shop.test')->create();
    $other = Store::factory()->withDomain('other.test')->create();

    $decor = Category::factory()->for($store)->create(['slug' => 'dekoracje']);
    $lamps = Category::factory()->childOf($decor)->create(['slug' => 'lampy']);
    $figures = Category::factory()->for($store)->create(['slug' => 'figurki']);

    Product::factory()->inStore($store, position: 1)->priced(2000)->hasAttached($decor)->create(['slug' => 'vase', 'name' => 'Wazon', 'stock_quantity' => 5]);
    Product::factory()->inStore($store, position: 2)->priced(4500)->hasAttached($lamps)->hasAttached($decor)->create(['slug' => 'lamp', 'name' => 'Lampa', 'stock_quantity' => null]);
    Product::factory()->inStore($store, position: 3)->priced(8000)->hasAttached($figures)->create(['slug' => 'dragon', 'stock_quantity' => 0]);
    Product::factory()->inStore($store, position: 4)->priced(12000)->hasAttached($figures)->create(['slug' => 'castle', 'stock_quantity' => null]);
    Product::factory()->inStore($store, visible: false)->priced(100)->hasAttached($figures)->create(['slug' => 'hidden', 'stock_quantity' => 3]);
    Product::factory()->inStore($other)->priced(50)->create(['slug' => 'foreign', 'stock_quantity' => 3]);
});

it('filters by a price range in minor units', function () {
    expect(filteredSlugs(['price_min' => 4500]))->toBe(['lamp', 'dragon', 'castle'])
        ->and(filteredSlugs(['price_max' => 4500]))->toBe(['vase', 'lamp'])
        ->and(filteredSlugs(['price_min' => 2001, 'price_max' => 8000]))->toBe(['lamp', 'dragon']);
});

it('filters by availability', function (array $availability, array $expected) {
    expect(filteredSlugs(['availability' => $availability]))->toBe($expected);
})->with([
    'in stock' => [['in_stock'], ['vase']],
    'made to order' => [['made_to_order'], ['lamp', 'castle']],
    'in stock or made to order' => [['in_stock', 'made_to_order'], ['vase', 'lamp', 'castle']],
    'out of stock' => [['out_of_stock'], ['dragon']],
    'every state' => [['in_stock', 'made_to_order', 'out_of_stock'], ['vase', 'lamp', 'dragon', 'castle']],
]);

it('combines filters with the category and the search', function () {
    expect(filteredSlugs(['category' => 'figurki', 'availability' => ['made_to_order']]))->toBe(['castle'])
        ->and(filteredSlugs(['category' => 'dekoracje', 'price_max' => 3000]))->toBe(['vase'])
        ->and(filteredSlugs(['search' => 'wazon', 'availability' => ['in_stock'], 'price_min' => 1000]))->toBe(['vase'])
        ->and(filteredSlugs(['search' => 'wazon', 'availability' => ['in_stock'], 'price_min' => 2500]))->toBe([]);
});

it('counts the availability of the query without its own filter', function () {
    filteredListing(['category' => 'figurki', 'availability' => ['made_to_order']])
        ->assertJsonPath('meta.total', 1)
        ->assertJsonPath('meta.facets.availability', ['in_stock' => 0, 'made_to_order' => 1, 'out_of_stock' => 1]);

    filteredListing(['price_max' => 5000])
        ->assertJsonPath('meta.facets.availability', ['in_stock' => 1, 'made_to_order' => 1, 'out_of_stock' => 0]);
});

it('reports the price range of the query without the price filter', function () {
    filteredListing(['category' => 'dekoracje', 'price_min' => 3000])
        ->assertJsonPath('meta.total', 1)
        ->assertJsonPath('meta.facets.price.min', ['amount' => 2000, 'currency' => 'PLN'])
        ->assertJsonPath('meta.facets.price.max', ['amount' => 4500, 'currency' => 'PLN']);

    filteredListing(['search' => 'nothing-matches'])
        ->assertJsonPath('meta.facets.price', ['min' => null, 'max' => null]);
});

it('counts distinct products per category including subcategories', function () {
    expect(categoryCounts())->toEqual(['dekoracje' => 2, 'lampy' => 1, 'figurki' => 2])
        ->and(categoryCounts(['category' => 'lampy', 'availability' => ['in_stock']]))->toEqual(['dekoracje' => 1, 'lampy' => 0, 'figurki' => 0]);
});

it('never counts products of another store or hidden ones', function () {
    filteredListing()
        ->assertJsonPath('meta.facets.availability', ['in_stock' => 1, 'made_to_order' => 2, 'out_of_stock' => 1])
        ->assertJsonPath('meta.facets.price.min.amount', 2000);

    getJson('/api/v1/products', ['X-Store-Domain' => 'other.test'])
        ->assertOk()
        ->assertJsonPath('meta.facets.availability.in_stock', 1)
        ->assertJsonPath('meta.facets.categories', []);
});

it('rejects invalid filters', function (array $query, string $field) {
    getJson('/api/v1/products?'.http_build_query($query), ['X-Store-Domain' => 'shop.test'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors($field);
})->with([
    'negative minimum' => [['price_min' => -1], 'price_min'],
    'maximum below minimum' => [['price_min' => 5000, 'price_max' => 1000], 'price_max'],
    'fractional price' => [['price_max' => '10.5'], 'price_max'],
    'unknown availability' => [['availability' => ['soon']], 'availability.0'],
    'availability not a list' => [['availability' => 'in_stock'], 'availability'],
    'repeated availability' => [['availability' => ['in_stock', 'in_stock']], 'availability.0'],
]);
