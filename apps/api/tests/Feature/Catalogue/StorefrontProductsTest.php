<?php

use App\Models\Category;
use App\Models\Media;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\Store;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;

use function Pest\Laravel\getJson;

/**
 * @param  array<string, mixed>  $query
 * @return list<string>
 */
function listedSlugs(string $host, array $query = []): array
{
    $response = getJson('/api/v1/products?'.http_build_query($query), ['X-Store-Domain' => $host])->assertOk();

    /** @var list<string> $slugs */
    $slugs = $response->json('data.*.slug');

    return $slugs;
}

it('lists a product assigned to two stores in both and in no other', function () {
    $main = Store::factory()->withDomain('main.test')->create();
    $niche = Store::factory()->withDomain('niche.test')->create();
    Store::factory()->withDomain('other.test')->create();

    Product::factory()->inStore($main)->inStore($niche)->create(['slug' => 'shared']);

    expect(listedSlugs('main.test'))->toBe(['shared'])
        ->and(listedSlugs('niche.test'))->toBe(['shared'])
        ->and(listedSlugs('other.test'))->toBe([]);

    getJson('/api/v1/products/shared', ['X-Store-Domain' => 'niche.test'])->assertOk();
    getJson('/api/v1/products/shared', ['X-Store-Domain' => 'other.test'])->assertNotFound();
});

it('lists only active products visible in the store', function () {
    $store = Store::factory()->withDomain('shop.test')->create();

    Product::factory()->inStore($store)->create(['slug' => 'active']);
    Product::factory()->inStore($store, visible: false)->create(['slug' => 'hidden']);
    Product::factory()->draft()->inStore($store)->create(['slug' => 'draft']);
    Product::factory()->archived()->inStore($store)->create(['slug' => 'archived']);
    Product::factory()->inStore($store)->create(['slug' => 'deleted'])->delete();

    expect(listedSlugs('shop.test'))->toBe(['active']);

    foreach (['hidden', 'draft', 'archived', 'deleted'] as $slug) {
        getJson("/api/v1/products/{$slug}", ['X-Store-Domain' => 'shop.test'])->assertNotFound();
    }
});

it('filters by a category including its subcategories', function () {
    $store = Store::factory()->withDomain('shop.test')->create();
    $decor = Category::factory()->for($store)->create(['slug' => 'dekoracje']);
    $lamps = Category::factory()->childOf($decor)->create(['slug' => 'lampy']);
    $figures = Category::factory()->for($store)->create(['slug' => 'figurki']);

    Product::factory()->inStore($store, position: 1)->hasAttached($decor)->create(['slug' => 'vase']);
    Product::factory()->inStore($store, position: 2)->hasAttached($lamps)->create(['slug' => 'lamp']);
    Product::factory()->inStore($store, position: 3)->hasAttached($figures)->create(['slug' => 'dragon']);

    expect(listedSlugs('shop.test', ['category' => 'dekoracje']))->toBe(['vase', 'lamp'])
        ->and(listedSlugs('shop.test', ['category' => 'lampy']))->toBe(['lamp']);
});

it('rejects a category of another store', function () {
    Store::factory()->withDomain('shop.test')->create();
    Category::factory()->create(['slug' => 'obca']);

    getJson('/api/v1/products?category=obca', ['X-Store-Domain' => 'shop.test'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('category');
});

it('searches by name and sku case-insensitively', function () {
    $store = Store::factory()->withDomain('shop.test')->create();

    Product::factory()->inStore($store, position: 1)->create(['slug' => 'dragon', 'name' => 'Smok przegubowy', 'sku' => 'DRUK-1']);
    Product::factory()->inStore($store, position: 2)->create(['slug' => 'vase', 'name' => 'Wazon', 'sku' => 'SMOKE-2']);
    Product::factory()->inStore($store, position: 3)->create(['slug' => 'lamp', 'name' => 'Lampa', 'sku' => 'LAMP-3']);

    expect(listedSlugs('shop.test', ['search' => 'smok']))->toBe(['dragon', 'vase'])
        ->and(listedSlugs('shop.test', ['search' => 'lamp-3']))->toBe(['lamp'])
        ->and(listedSlugs('shop.test', ['search' => '%']))->toBe([]);
});

it('sorts the products', function (string $sort, array $expected) {
    $store = Store::factory()->withDomain('shop.test')->create();

    Carbon::setTestNow('2026-01-01 10:00');
    Product::factory()->inStore($store, position: 2)->priced(5000)->create(['slug' => 'b', 'name' => 'Beta']);
    Carbon::setTestNow('2026-01-02 10:00');
    Product::factory()->inStore($store, position: 0)->priced(9000)->create(['slug' => 'c', 'name' => 'Gamma']);
    Carbon::setTestNow('2026-01-03 10:00');
    Product::factory()->inStore($store, position: 1)->priced(1000)->create(['slug' => 'a', 'name' => 'Alfa']);
    Carbon::setTestNow();

    expect(listedSlugs('shop.test', ['sort' => $sort]))->toBe($expected);
})->with([
    'store position' => ['position', ['c', 'a', 'b']],
    'newest' => ['newest', ['a', 'c', 'b']],
    'price ascending' => ['price', ['a', 'b', 'c']],
    'price descending' => ['-price', ['c', 'b', 'a']],
    'name' => ['name', ['a', 'b', 'c']],
]);

it('paginates the products', function () {
    $store = Store::factory()->withDomain('shop.test')->create();

    foreach (range(1, 5) as $position) {
        Product::factory()->inStore($store, position: $position)->create(['slug' => "product-{$position}"]);
    }

    getJson('/api/v1/products?per_page=2&page=3', ['X-Store-Domain' => 'shop.test'])
        ->assertOk()
        ->assertJsonPath('data.*.slug', ['product-5'])
        ->assertJsonPath('meta.total', 5)
        ->assertJsonPath('meta.last_page', 3)
        ->assertJsonPath('meta.per_page', 2);
});

it('rejects invalid listing parameters', function (array $query, string $field) {
    Store::factory()->withDomain('shop.test')->create();

    getJson('/api/v1/products?'.http_build_query($query), ['X-Store-Domain' => 'shop.test'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors($field);
})->with([
    'too many per page' => [['per_page' => 49], 'per_page'],
    'unknown sort' => [['sort' => 'random'], 'sort'],
    'page zero' => [['page' => 0], 'page'],
]);

it('shows product details with images and categories of the current store', function () {
    $store = Store::factory()->withDomain('shop.test')->create();
    $other = Store::factory()->create();
    $category = Category::factory()->for($store)->create(['slug' => 'figurki']);
    $foreignCategory = Category::factory()->for($other)->create(['slug' => 'obca']);

    $product = Product::factory()
        ->inStore($store)
        ->inStore($other)
        ->hasAttached($category)
        ->hasAttached($foreignCategory)
        ->priced(8900)
        ->create(['slug' => 'dragon', 'stock_quantity' => null]);
    ProductImage::factory()->for($product)->create(['position' => 1]);
    $first = ProductImage::factory()->for($product)->for(Media::factory()->state(['path' => 'media/first/original.jpg']))->create(['position' => 0]);

    getJson('/api/v1/products/dragon', ['X-Store-Domain' => 'shop.test'])
        ->assertOk()
        ->assertJsonPath('data.price', ['amount' => 8900, 'currency' => 'PLN'])
        ->assertJsonPath('data.availability', 'made_to_order')
        ->assertJsonPath('data.images.0.url', Storage::disk(Media::VARIANTS_DISK)->url('media/first/800.webp'))
        ->assertJsonPath('data.images.0.media_id', $first->media_id)
        ->assertJsonCount(2, 'data.images')
        ->assertJsonPath('data.categories.*.slug', ['figurki']);
});

it('returns only the main image in the listing', function () {
    $store = Store::factory()->withDomain('shop.test')->create();
    $product = Product::factory()->inStore($store)->create();
    ProductImage::factory()->count(3)->for($product)->sequence(['position' => 2], ['position' => 1], ['position' => 0])->create();

    getJson('/api/v1/products', ['X-Store-Domain' => 'shop.test'])
        ->assertOk()
        ->assertJsonCount(1, 'data.0.images')
        ->assertJsonPath('data.0.images.0.position', 0);
});

it('matches category slugs strictly', function () {
    $store = Store::factory()->withDomain('shop.test')->create();
    $plain = Category::factory()->for($store)->create(['slug' => '42']);
    $padded = Category::factory()->for($store)->create(['slug' => '042']);

    Product::factory()->inStore($store)->hasAttached($plain)->create(['slug' => 'plain']);
    Product::factory()->inStore($store)->hasAttached($padded)->create(['slug' => 'padded']);

    expect(listedSlugs('shop.test', ['category' => '042']))->toBe(['padded'])
        ->and(listedSlugs('shop.test', ['category' => '42']))->toBe(['plain']);
});

it('returns the visible products for a batch of slugs and skips the rest', function () {
    $store = Store::factory()->withDomain('shop.test')->create();
    $other = Store::factory()->withDomain('other.test')->create();

    Product::factory()->inStore($store, position: 2)->create(['slug' => 'lamp']);
    Product::factory()->inStore($store, position: 1)->create(['slug' => 'vase']);
    Product::factory()->inStore($store, visible: false)->create(['slug' => 'hidden']);
    Product::factory()->draft()->inStore($store)->create(['slug' => 'draft']);
    Product::factory()->inStore($other)->create(['slug' => 'foreign']);
    Product::factory()->inStore($store)->create(['slug' => 'not-asked']);

    expect(listedSlugs('shop.test', ['slugs' => ['lamp', 'hidden', 'draft', 'foreign', 'missing', 'vase', 'lamp']]))
        ->toBe(['vase', 'lamp']);
});

it('returns every requested slug on one page by default', function () {
    $store = Store::factory()->withDomain('shop.test')->create();
    $slugs = array_map(fn (int $number): string => "product-{$number}", range(1, 30));

    foreach ($slugs as $slug) {
        Product::factory()->inStore($store)->create(['slug' => $slug]);
    }

    getJson('/api/v1/products?'.http_build_query(['slugs' => $slugs]), ['X-Store-Domain' => 'shop.test'])
        ->assertOk()
        ->assertJsonCount(30, 'data')
        ->assertJsonPath('meta.per_page', 30);
});

it('accepts at most 48 slugs in one request', function () {
    Store::factory()->withDomain('shop.test')->create();
    $slugs = array_map(fn (int $number): string => "product-{$number}", range(1, 49));

    getJson('/api/v1/products?'.http_build_query(['slugs' => $slugs]), ['X-Store-Domain' => 'shop.test'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('slugs');

    getJson('/api/v1/products?slugs=lamp', ['X-Store-Domain' => 'shop.test'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('slugs');
});
