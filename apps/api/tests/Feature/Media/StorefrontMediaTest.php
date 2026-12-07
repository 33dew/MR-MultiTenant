<?php

use App\Models\Media;
use App\Models\Store;
use App\Models\StorePage;
use App\Pages\PageData;

use function Pest\Laravel\getJson;

function galleryOf(int ...$ids): PageData
{
    return new PageData([['type' => 'Gallery', 'props' => ['id' => 'Gallery-1', 'items' => array_map(fn (int $id): array => ['imageId' => $id], $ids)]]]);
}

it('returns only images of published pages of the current store', function () {
    $store = Store::factory()->withDomain('shop.test')->create();
    $other = Store::factory()->withDomain('other.test')->create();
    $published = Media::factory()->create();
    $draft = Media::factory()->create();
    $foreign = Media::factory()->create();
    $unused = Media::factory()->create();

    $page = StorePage::factory()->for($store)->create(['draft' => galleryOf($published->id)]);
    $page->publishDraft();
    $page->draft = galleryOf($published->id, $draft->id);
    $page->save();
    StorePage::factory()->for($other)->published()->create(['draft' => galleryOf($foreign->id)]);

    $ids = implode('&', array_map(fn (Media $media): string => "ids[]={$media->id}", [$published, $draft, $foreign, $unused]));

    getJson("/api/v1/media?{$ids}", storefront('shop.test'))
        ->assertOk()
        ->assertJsonPath('data.*.id', [$published->id])
        ->assertJsonPath('data.0.alt', $published->alt)
        ->assertJsonPath('data.0.variants.*.width', [400, 800])
        ->assertJsonMissingPath('data.0.original_url');
    getJson("/api/v1/media?{$ids}", storefront('other.test'))
        ->assertOk()
        ->assertJsonPath('data.*.id', [$foreign->id]);
});

it('serves only processed images, with the largest variant as the url', function () {
    $store = Store::factory()->withDomain('shop.test')->create();
    $ready = Media::factory()->create();
    $failed = Media::factory()->failed()->create();
    StorePage::factory()->for($store)->published()->create(['draft' => galleryOf($ready->id, $failed->id)]);

    getJson("/api/v1/media?ids[]={$ready->id}&ids[]={$failed->id}", storefront('shop.test'))
        ->assertOk()
        ->assertJsonPath('data.*.id', [$ready->id])
        ->assertJsonPath('data.0.url', $ready->displayUrl())
        ->assertJsonPath('data.0.url', fn (string $url): bool => str_ends_with($url, '/800.webp'));
});

it('forgets the images of a withdrawn or deleted page', function () {
    $store = Store::factory()->withDomain('shop.test')->create();
    $media = Media::factory()->create();
    $page = StorePage::factory()->for($store)->published()->create(['draft' => galleryOf($media->id)]);

    getJson("/api/v1/media?ids[]={$media->id}", storefront('shop.test'))->assertJsonCount(1, 'data');

    $page->delete();

    getJson("/api/v1/media?ids[]={$media->id}", storefront('shop.test'))->assertJsonCount(0, 'data');
});

it('validates the ids', function (string $query) {
    Store::factory()->withDomain('shop.test')->create();

    getJson("/api/v1/media{$query}", storefront('shop.test'))
        ->assertUnprocessable();
})->with([
    'missing' => [''],
    'not a number' => ['?ids[]=abc'],
    'too many' => ['?'.implode('&', array_map(fn (int $id): string => "ids[]={$id}", range(1, 101)))],
]);
