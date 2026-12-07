<?php

use App\Models\Category;
use App\Models\Media;
use App\Models\Product;
use App\Models\ProductImage;
use App\Stores\CurrentStore;
use Database\Seeders\CatalogueSeeder;
use Database\Seeders\StoreSeeder;
use Illuminate\Support\Facades\Storage;

use function Pest\Laravel\getJson;
use function Pest\Laravel\seed;

beforeEach(function () {
    Storage::fake(Media::ORIGINALS_DISK);
    Storage::fake(Media::VARIANTS_DISK);
});

it('seeds a catalogue with products shared between stores', function () {
    seed([StoreSeeder::class, CatalogueSeeder::class]);

    $dragon = 'smok-przegubowy-ognik';

    getJson("/api/v1/products/{$dragon}", ['X-Store-Domain' => 'multitenant.localhost'])->assertOk();
    getJson("/api/v1/products/{$dragon}", ['X-Store-Domain' => 'zabawki.multitenant.localhost'])->assertOk();
    getJson("/api/v1/products/{$dragon}", ['X-Store-Domain' => 'auto.multitenant.localhost'])->assertNotFound();

    foreach (['multitenant.localhost', 'auto.multitenant.localhost', 'zabawki.multitenant.localhost'] as $host) {
        getJson('/api/v1/categories', ['X-Store-Domain' => $host])->assertOk()->assertJsonCount(4, 'data');
    }

    Storage::disk(Media::ORIGINALS_DISK)->assertExists('media/seed/products/druk-smok-01/original.png');
    Storage::disk(Media::VARIANTS_DISK)->assertMissing('media/seed/products/druk-smok-01/original.png');
    Storage::disk(Media::VARIANTS_DISK)->assertExists(['media/seed/products/druk-smok-01/400.webp', 'media/seed/products/druk-smok-01/600.webp']);
});

it('can be run again without duplicates', function () {
    seed([StoreSeeder::class, CatalogueSeeder::class]);

    $counts = fn (): array => [
        Product::query()->count(),
        app(CurrentStore::class)->runAcrossAllStores(fn () => Category::query()->count()),
        ProductImage::query()->count(),
        Media::query()->count(),
    ];
    $before = $counts();

    seed(CatalogueSeeder::class);

    expect($counts())->toBe($before);
});
