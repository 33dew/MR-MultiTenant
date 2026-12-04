<?php

use App\Models\Category;
use App\Models\Store;
use App\Models\StorePage;
use App\Pages\Actions\PublishPage;
use App\Pages\Actions\UnpublishPage;
use App\Pages\PublishedPage;
use App\Pages\PublishedPages;
use App\Stores\CurrentStore;
use Database\Factories\StorePageFactory;
use Database\Seeders\CatalogueSeeder;
use Database\Seeders\PageSeeder;
use Database\Seeders\StoreSeeder;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

use function Pest\Laravel\getJson;
use function Pest\Laravel\seed;

it('returns the published version of a page of the current store', function () {
    $store = Store::factory()->withDomain('shop.test')->create();
    $page = StorePage::factory()->for($store)->published()->create(['title' => 'Start', 'draft' => StorePageFactory::hero('Opublikowany')]);
    $page->draft = StorePageFactory::hero('Szkic');
    $page->version = 2;
    $page->save();

    getJson('/api/v1/pages/home', ['X-Store-Domain' => 'shop.test'])
        ->assertOk()
        ->assertJsonPath('data.slug', 'home')
        ->assertJsonPath('data.title', 'Start')
        ->assertJsonPath('data.published.content.0.type', 'Hero')
        ->assertJsonPath('data.published.content.0.props.title', 'Opublikowany')
        ->assertJsonMissingPath('data.draft');
});

it('answers 404 for a page that is not published or belongs to another store', function () {
    Store::factory()->withDomain('shop.test')->create();
    $other = Store::factory()->withDomain('other.test')->create();
    StorePage::factory()->for($other)->published()->create();
    StorePage::factory()->for($other)->create(['slug' => 'szkic']);

    getJson('/api/v1/pages/home', ['X-Store-Domain' => 'shop.test'])->assertNotFound();
    getJson('/api/v1/pages/szkic', ['X-Store-Domain' => 'other.test'])->assertNotFound();
    getJson('/api/v1/pages/home', ['X-Store-Domain' => 'other.test'])->assertOk();
});

it('serves a published page from the cache', function () {
    $store = Store::factory()->withDomain('shop.test')->create();
    StorePage::factory()->for($store)->published()->create(['draft' => StorePageFactory::hero('Z bazy')]);

    getJson('/api/v1/pages/home', ['X-Store-Domain' => 'shop.test'])->assertOk();

    DB::enableQueryLog();
    getJson('/api/v1/pages/home', ['X-Store-Domain' => 'shop.test'])
        ->assertOk()
        ->assertJsonPath('data.published.content.0.props.title', 'Z bazy');

    expect(collect(DB::getQueryLog())->pluck('query')->filter(fn (mixed $query): bool => is_string($query) && str_contains($query, 'store_pages')))->toBeEmpty();
});

it('caches a missing page too', function () {
    $store = Store::factory()->withDomain('shop.test')->create();

    getJson('/api/v1/pages/home', ['X-Store-Domain' => 'shop.test'])->assertNotFound();

    expect(Cache::get(PublishedPages::key($store->id, 'home', 0)))->toBe('missing');
});

it('seeds a published home page for every store', function () {
    seed([StoreSeeder::class, CatalogueSeeder::class, PageSeeder::class, PageSeeder::class]);

    $types = fn (string $host): mixed => getJson('/api/v1/pages/home', ['X-Store-Domain' => $host])->assertOk()->json('data.published.content.*.type');

    expect($types('multitenant.localhost'))->toBe(['Hero', 'UspBar', 'ProductGrid', 'CategoryTiles', 'ProductGrid', 'MadeToOrder', 'Banner'])
        ->and($types('auto.multitenant.localhost'))->toBe(['Hero', 'CategoryTiles', 'ProductGrid', 'TextImage'])
        ->and($types('zabawki.multitenant.localhost'))->toBe(['Hero', 'LinkTiles', 'CategoryTiles', 'ProductGrid', 'Banner'])
        ->and(StorePage::query()->withoutGlobalScopes()->count())->toBe(3);
});

it('seeds pages that point only at categories and products of their store', function () {
    seed([StoreSeeder::class, CatalogueSeeder::class, PageSeeder::class]);

    foreach (Store::query()->with('domains')->get() as $store) {
        $host = $store->domains->firstOrFail()->host;
        $blocks = getJson('/api/v1/pages/home', ['X-Store-Domain' => $host])->json('data.published.content');
        assert(is_array($blocks));

        $categories = Category::query()->withoutGlobalScopes()->where('store_id', $store->id)->pluck('slug')->all();

        foreach (array_filter(Arr::flatten((array) data_get($blocks, '*.props.items.*.category'))) as $category) {
            expect($categories)->toContain($category);
        }

        foreach (array_filter(Arr::flatten((array) data_get($blocks, '*.props.products.*.product')), is_string(...)) as $product) {
            getJson("/api/v1/products/{$product}", ['X-Store-Domain' => $host])->assertOk();
        }
    }
});

it('serves the published title, not the title of a newer draft, after a cache miss', function () {
    $store = Store::factory()->withDomain('shop.test')->create();
    $page = StorePage::factory()->for($store)->published()->create(['title' => 'Opublikowany tytuł']);
    $page->fill(['title' => 'Tytuł szkicu', 'draft' => StorePageFactory::hero('Szkic')]);
    $page->version = 2;
    $page->save();

    Cache::flush();

    getJson('/api/v1/pages/home', ['X-Store-Domain' => 'shop.test'])
        ->assertOk()
        ->assertJsonPath('data.title', 'Opublikowany tytuł');
});

it('never serves a withdrawn page from a value cached before the withdrawal', function () {
    $store = Store::factory()->withDomain('shop.test')->create();
    $page = StorePage::factory()->for($store)->published()->create(['draft' => StorePageFactory::hero('Stara')]);
    $staleRead = PublishedPage::of($page);
    assert($staleRead !== null);

    $currentStore = app(CurrentStore::class);

    $currentStore->runAs($store, fn (): StorePage => app(UnpublishPage::class)($store, 'home'));
    Cache::add(PublishedPages::key($store->id, 'home', 0), $staleRead->toCache(), 3600);

    getJson('/api/v1/pages/home', ['X-Store-Domain' => 'shop.test'])->assertNotFound();

    $currentStore->runAs($store, fn (): StorePage => app(PublishPage::class)($store, 'home', 1));
    Cache::add(PublishedPages::key($store->id, 'home', 1), 'missing', 3600);

    getJson('/api/v1/pages/home', ['X-Store-Domain' => 'shop.test'])
        ->assertOk()
        ->assertJsonPath('data.published.content.0.props.title', 'Stara');
});

it('drops a cached missing page when the seeder creates it', function () {
    seed([StoreSeeder::class, CatalogueSeeder::class]);

    getJson('/api/v1/pages/home', ['X-Store-Domain' => 'auto.multitenant.localhost'])->assertNotFound();

    seed(PageSeeder::class);

    getJson('/api/v1/pages/home', ['X-Store-Domain' => 'auto.multitenant.localhost'])->assertOk();
});
