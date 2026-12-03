<?php

use App\Models\Product;
use App\Models\ProductImage;
use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Http\Testing\File;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

use function Pest\Laravel\deleteJson;
use function Pest\Laravel\post;

beforeEach(function () {
    Storage::fake(ProductImage::DISK);
});

function fakePng(string $name, int $kilobytes = 0): File
{
    $pixel = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', true);
    $file = UploadedFile::fake()->createWithContent($name, (string) $pixel);

    return $kilobytes > 0 ? $file->size($kilobytes) : $file;
}

it('uploads images in order', function () {
    $product = Product::factory()->create();

    post("/api/v1/admin/products/{$product->id}/images", ['image' => fakePng('a.png'), 'alt' => 'Przód'], ['Accept' => 'application/json'])
        ->assertCreated()
        ->assertJsonPath('data.position', 0)
        ->assertJsonPath('data.alt', 'Przód');
    post("/api/v1/admin/products/{$product->id}/images", ['image' => fakePng('b.png')], ['Accept' => 'application/json'])
        ->assertCreated()
        ->assertJsonPath('data.position', 1);

    $paths = $product->images()->pluck('path')->all();

    expect($paths)->toHaveCount(2);
    Storage::disk(ProductImage::DISK)->assertExists($paths);
});

it('rejects files that are not raster images', function (File $file) {
    $product = Product::factory()->create();

    post("/api/v1/admin/products/{$product->id}/images", ['image' => $file], ['Accept' => 'application/json'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('image');
})->with([
    'svg' => fn () => UploadedFile::fake()->createWithContent('logo.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>'),
    'pdf' => fn () => UploadedFile::fake()->create('file.pdf', 10, 'application/pdf'),
    'too large' => fn () => fakePng('big.png', 6 * 1024),
]);

it('deletes an image with its file', function () {
    $product = Product::factory()->create();
    Storage::disk(ProductImage::DISK)->put('products/1/a.jpg', 'image');
    $image = ProductImage::factory()->for($product)->create(['path' => 'products/1/a.jpg']);

    deleteJson("/api/v1/admin/products/{$product->id}/images/{$image->id}")->assertNoContent();

    expect(ProductImage::query()->whereKey($image->id)->exists())->toBeFalse();
    Storage::disk(ProductImage::DISK)->assertMissing('products/1/a.jpg');
});

it('does not delete an image of another product', function () {
    $product = Product::factory()->create();
    $image = ProductImage::factory()->create();

    deleteJson("/api/v1/admin/products/{$product->id}/images/{$image->id}")->assertNotFound();

    expect(ProductImage::query()->whereKey($image->id)->exists())->toBeTrue();
});

it('keeps the image when its file cannot be deleted', function () {
    $product = Product::factory()->create();
    $image = ProductImage::factory()->for($product)->create();

    $disk = Mockery::mock(Filesystem::class);
    $disk->shouldReceive('delete')->once()->with($image->path)->andReturnFalse();
    Storage::set(ProductImage::DISK, $disk);

    deleteJson("/api/v1/admin/products/{$product->id}/images/{$image->id}")->assertServerError();

    expect(ProductImage::query()->whereKey($image->id)->exists())->toBeTrue();
});
