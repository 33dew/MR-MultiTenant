<?php

use App\Models\Store;
use Database\Seeders\StoreSeeder;
use Illuminate\Support\Facades\Storage;

use function Pest\Laravel\getJson;
use function Pest\Laravel\seed;

it('returns the store for each seeded host', function (string $host, string $slug, bool $primary) {
    seed(StoreSeeder::class);

    getJson('/api/v1/store', ['X-Store-Domain' => $host])
        ->assertOk()
        ->assertJsonPath('data.slug', $slug)
        ->assertJsonPath('data.is_primary', $primary)
        ->assertJsonPath('data.currency', 'PLN');
})->with([
    'main store' => ['multitenant.localhost', 'druk-3d', true],
    'car gadgets' => ['auto.multitenant.localhost', 'auto-gadzety', false],
    'toys' => ['zabawki.multitenant.localhost', 'zabawki', false],
]);

it('returns the store resource shape', function () {
    $store = Store::factory()->withDomain('shop.test')->create([
        'name' => 'Shop',
        'theme' => ['accent' => '#000000', 'logo_path' => 'logos/shop.svg'],
    ]);

    getJson('/api/v1/store', ['X-Store-Domain' => 'shop.test'])
        ->assertOk()
        ->assertExactJson(['data' => [
            'id' => $store->id,
            'slug' => $store->slug,
            'name' => 'Shop',
            'is_primary' => false,
            'currency' => 'PLN',
            'locale' => 'pl',
            'theme' => ['accent' => '#000000', 'accent_dark' => null, 'preset' => 'druk'],
            'logo_url' => Storage::disk('public')->url('logos/shop.svg'),
            'url' => 'http://shop.test',
            'seo' => [
                'title_template' => null,
                'meta_description' => null,
                'og_image' => null,
                'is_indexable' => true,
                'organization' => [
                    'name' => null,
                    'vat_id' => null,
                    'street_address' => null,
                    'postal_code' => null,
                    'city' => null,
                    'country_code' => null,
                    'email' => null,
                    'phone' => null,
                    'social_links' => [],
                ],
            ],
        ]]);
});

it('matches the host case-insensitively and ignores the port', function () {
    $store = Store::factory()->withDomain('shop.test')->create();

    getJson('/api/v1/store', ['X-Store-Domain' => 'Shop.TEST:3000'])
        ->assertOk()
        ->assertJsonPath('data.id', $store->id);
});

it('responds with 404 for an unknown domain', function () {
    Store::factory()->withDomain('shop.test')->create();

    getJson('/api/v1/store', ['X-Store-Domain' => 'unknown.test'])->assertNotFound();
});

it('responds with 404 without the domain header', function () {
    Store::factory()->withDomain('shop.test')->create();

    getJson('/api/v1/store')->assertNotFound();
});

it('responds with 404 for an inactive store', function () {
    Store::factory()->inactive()->withDomain('shop.test')->create();

    getJson('/api/v1/store', ['X-Store-Domain' => 'shop.test'])->assertNotFound();
});
