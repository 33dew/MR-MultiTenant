<?php

use App\Models\Media;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\Store;

use function Pest\Laravel\deleteJson;
use function Pest\Laravel\getJson;
use function Pest\Laravel\postJson;

it('attaches library images in the given order after the existing ones', function () {
    $product = Product::factory()->create();
    ProductImage::factory()->for($product)->create(['position' => 0]);
    $first = Media::factory()->create();
    $second = Media::factory()->create();

    postJson("/api/v1/admin/products/{$product->id}/images", ['media_ids' => [$second->id, $first->id]])
        ->assertCreated()
        ->assertJsonPath('data.*.media_id', [$second->id, $first->id])
        ->assertJsonPath('data.*.position', [1, 2])
        ->assertJsonPath('data.0.alt', $second->alt)
        ->assertJsonPath('data.0.media.width', 1200);

    expect($product->images()->pluck('media_id')->all())->toHaveCount(3);
});

it('skips images the product already has', function () {
    $product = Product::factory()->create();
    $media = Media::factory()->create();
    ProductImage::factory()->for($product)->for($media)->create();

    postJson("/api/v1/admin/products/{$product->id}/images", ['media_ids' => [$media->id]])
        ->assertCreated()
        ->assertJsonCount(0, 'data');

    expect($product->images()->count())->toBe(1);
});

it('validates the media ids', function (mixed $ids) {
    $product = Product::factory()->create();

    postJson("/api/v1/admin/products/{$product->id}/images", ['media_ids' => $ids])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('media_ids');
})->with([
    'missing' => [null],
    'empty' => [[]],
    'not a list' => [['a' => 1]],
]);

it('rejects unknown and duplicated media ids', function () {
    $product = Product::factory()->create();
    $media = Media::factory()->create();

    postJson("/api/v1/admin/products/{$product->id}/images", ['media_ids' => [$media->id, 999_999]])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('media_ids.1');
    postJson("/api/v1/admin/products/{$product->id}/images", ['media_ids' => [$media->id, $media->id]])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('media_ids.0');
});

it('refuses images that are still processing or failed', function () {
    $product = Product::factory()->create();

    foreach ([Media::factory()->processing()->create(), Media::factory()->failed()->create()] as $media) {
        postJson("/api/v1/admin/products/{$product->id}/images", ['media_ids' => [$media->id]])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['media_ids' => __('errors.media.not_ready')]);
    }

    expect($product->images()->count())->toBe(0);
});

it('detaches an image and keeps the file in the library', function () {
    $product = Product::factory()->create();
    $image = ProductImage::factory()->for($product)->create();

    deleteJson("/api/v1/admin/products/{$product->id}/images/{$image->id}")->assertNoContent();

    expect(ProductImage::query()->whereKey($image->id)->exists())->toBeFalse()
        ->and(Media::query()->whereKey($image->media_id)->exists())->toBeTrue();
});

it('does not detach an image of another product', function () {
    $product = Product::factory()->create();
    $image = ProductImage::factory()->create();

    deleteJson("/api/v1/admin/products/{$product->id}/images/{$image->id}")->assertNotFound();

    expect(ProductImage::query()->whereKey($image->id)->exists())->toBeTrue();
});

it('serves product images with their variants on the storefront', function () {
    $store = Store::factory()->withDomain('shop.test')->create();
    $product = Product::factory()->inStore($store)->create();
    $media = Media::factory()->create(['alt' => 'Smok']);
    ProductImage::factory()->for($product)->for($media)->create();

    getJson("/api/v1/products/{$product->slug}", storefront('shop.test'))
        ->assertOk()
        ->assertJsonPath('data.images.0.alt', 'Smok')
        ->assertJsonPath('data.images.0.url', $media->displayUrl())
        ->assertJsonPath('data.images.0.media.variants.*.width', [400, 800]);
});
