<?php

use App\Enums\MediaStatus;
use App\Media\MediaProcessor;
use App\Media\ProcessMedia;
use App\Models\Media;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\Store;
use App\Models\StorePage;
use App\Pages\PageData;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;

use function Pest\Laravel\deleteJson;
use function Pest\Laravel\getJson;
use function Pest\Laravel\patchJson;
use function Pest\Laravel\post;
use function Pest\Laravel\postJson;

beforeEach(function () {
    Storage::fake(Media::ORIGINALS_DISK);
    Storage::fake(Media::VARIANTS_DISK);
});

function jpegWithExif(): string
{
    $upload = imageUpload('exif.jpg', 600, 400, 'jpeg');
    $jpeg = (string) file_get_contents($upload->getRealPath());
    $exif = "Exif\0\0GPSInfo-marker";

    return substr($jpeg, 0, 2)."\xFF\xE1".pack('n', strlen($exif) + 2).$exif.substr($jpeg, 2);
}

function heroWithImage(int $mediaId, string $id = 'Hero-1'): PageData
{
    return new PageData([['type' => 'Hero', 'props' => ['id' => $id, 'title' => 'Hej', 'imageId' => $mediaId]]]);
}

it('uploads several images and processes them into webp variants', function () {
    post('/api/v1/admin/media', ['files' => [imageUpload('duzy.png', 2000, 1000), imageUpload('maly.jpg', 300, 200, 'jpeg')]], ['Accept' => 'application/json'])
        ->assertCreated()
        ->assertJsonPath('data.*.original_name', ['duzy.png', 'maly.jpg'])
        ->assertJsonPath('data.0.mime_type', 'image/png')
        ->assertJsonPath('data.0.width', 2000)
        ->assertJsonPath('data.0.height', 1000);

    $large = Media::query()->where('original_name', 'duzy.png')->sole();
    $small = Media::query()->where('original_name', 'maly.jpg')->sole();

    expect($large->isReady())->toBeTrue()
        ->and(array_map(fn ($variant) => [$variant->width, $variant->height], $large->variants))->toBe([[400, 200], [800, 400], [1600, 800]])
        ->and(array_map(fn ($variant) => $variant->width, $small->variants))->toBe([300])
        ->and($large->displayUrl())->toEndWith('/1600.webp');

    Storage::disk(Media::ORIGINALS_DISK)->assertExists($large->path);
    Storage::disk(Media::VARIANTS_DISK)->assertMissing($large->path);
    Storage::disk(Media::VARIANTS_DISK)->assertExists(array_map(fn ($variant) => $variant->path, $large->variants));
    expect(Storage::disk(Media::VARIANTS_DISK)->mimeType($large->variants[0]->path))->toBe('image/webp');
});

it('publishes variants without the camera metadata of the original', function () {
    $file = UploadedFile::fake()->createWithContent('gps.jpg', jpegWithExif());

    post('/api/v1/admin/media', ['files' => [$file]], ['Accept' => 'application/json'])->assertCreated();

    $media = Media::query()->sole();
    $variant = Storage::disk(Media::VARIANTS_DISK)->get($media->variants[0]->path);

    expect(Storage::disk(Media::ORIGINALS_DISK)->get($media->path))->toContain('GPSInfo-marker')
        ->and($variant)->not->toBeNull()
        ->and((string) $variant)->not->toContain('Exif')
        ->and((string) $variant)->not->toContain('GPSInfo-marker');
});

it('refuses truncated images at upload', function () {
    $complete = imageUpload('pelny.jpg', 800, 600, 'jpeg');
    $binary = (string) file_get_contents($complete->getRealPath());
    $truncated = UploadedFile::fake()->createWithContent('uciety.jpg', substr($binary, 0, intdiv(strlen($binary), 2)));

    post('/api/v1/admin/media', ['files' => [$truncated]], ['Accept' => 'application/json'])
        ->assertUnprocessable()
        ->assertJsonPath('errors', fn (array $errors): bool => str_contains(json_encode($errors, JSON_UNESCAPED_UNICODE) ?: '', 'uszkodzone'));
});

it('refuses images over the pixel budget even within the dimension limit', function () {
    config(['shop.media.max_pixels' => 1_000_000]);

    post('/api/v1/admin/media', ['files' => [imageUpload('duzy.png', 1001, 1000)]], ['Accept' => 'application/json'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('files.0');
});

it('marks the media failed when processing keeps failing and lets the admin retry', function () {
    Queue::fake();
    $media = Media::factory()->processing()->create();

    (new ProcessMedia($media->id))->failed(new RuntimeException('Out of memory'));

    expect($media->refresh()->status)->toBe(MediaStatus::Failed);

    postJson("/api/v1/admin/media/{$media->id}/retry")
        ->assertOk()
        ->assertJsonPath('data.status', 'processing');
    postJson("/api/v1/admin/media/{$media->id}/retry")
        ->assertConflict()
        ->assertJsonPath('reason', 'media_not_failed');

    Queue::assertPushed(ProcessMedia::class, 1);
});

it('marks the media failed when the processing job cannot be queued', function () {
    Exceptions::fake();
    Queue::shouldReceive('connection')->andThrow(new RuntimeException('Redis is down'));

    post('/api/v1/admin/media', ['files' => [imageUpload('a.png')]], ['Accept' => 'application/json'])
        ->assertCreated()
        ->assertJsonPath('data.0.status', 'failed');

    Exceptions::assertReported(RuntimeException::class);
});

it('fails a media whose original exceeds the pixel budget instead of exhausting memory', function () {
    $media = Media::factory()->processing()->create(['path' => 'media/x/original.png']);
    $upload = imageUpload('a.png', 1200, 1000);
    Storage::disk(Media::ORIGINALS_DISK)->put($media->path, (string) file_get_contents($upload->getRealPath()));
    config(['shop.media.max_pixels' => 1_000_000]);

    expect(fn () => app(MediaProcessor::class)->process($media))->toThrow(RuntimeException::class);
    expect($media->refresh()->variants)->toBe([]);
});

it('queues the processing after the upload', function () {
    Queue::fake();

    post('/api/v1/admin/media', ['files' => [imageUpload('a.webp', format: 'webp'), imageUpload('b.avif', format: 'avif')]], ['Accept' => 'application/json'])
        ->assertCreated()
        ->assertJsonPath('data.*.status', ['processing', 'processing'])
        ->assertJsonPath('data.*.mime_type', ['image/webp', 'image/avif']);

    Queue::assertPushed(ProcessMedia::class, 2);
});

it('rejects files that are not raster images, whatever their name says', function (UploadedFile $file) {
    Queue::fake();

    post('/api/v1/admin/media', ['files' => [$file]], ['Accept' => 'application/json'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('files.0');

    expect(Media::query()->count())->toBe(0);
    Queue::assertNothingPushed();
})->with([
    'svg' => fn () => UploadedFile::fake()->createWithContent('logo.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>'),
    'pdf' => fn () => UploadedFile::fake()->create('file.pdf', 10, 'application/pdf'),
    'text named png' => fn () => UploadedFile::fake()->createWithContent('photo.png', 'not an image at all'),
    'gif' => fn () => UploadedFile::fake()->createWithContent('anim.gif', base64_decode('R0lGODlhAQABAAAAACw=', true) ?: ''),
    'too large' => fn () => imageUpload('big.png')->size(11 * 1024),
    'too many pixels' => fn () => imageUpload('wide.png', 8001, 10),
]);

it('limits the number of files in one upload', function () {
    $files = array_map(fn (int $index) => imageUpload("{$index}.png"), range(1, 21));

    post('/api/v1/admin/media', ['files' => $files], ['Accept' => 'application/json'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('files');
});

it('lists the library newest first with search, ids and pagination', function () {
    $old = Media::factory()->create(['original_name' => 'smok.png', 'alt' => 'Smok', 'created_at' => now()->subDay()]);
    $new = Media::factory()->create(['original_name' => 'kratka.png', 'alt' => 'Kratka nawiewu']);
    Media::factory()->create(['original_name' => 'inne.png', 'alt' => 'Uchwyt', 'created_at' => now()->subDays(2)]);

    getJson('/api/v1/admin/media?per_page=2')
        ->assertOk()
        ->assertJsonPath('data.*.id', [$new->id, $old->id])
        ->assertJsonPath('meta.total', 3)
        ->assertJsonPath('data.0.url', $new->displayUrl())
        ->assertJsonMissingPath('data.0.original_url');
    getJson('/api/v1/admin/media?search=nawiew')->assertOk()->assertJsonPath('data.*.id', [$new->id]);
    getJson('/api/v1/admin/media?search=SMOK.p')->assertOk()->assertJsonPath('data.*.id', [$old->id]);
    getJson("/api/v1/admin/media?ids[]={$old->id}&ids[]=999")->assertOk()->assertJsonPath('data.*.id', [$old->id]);
    getJson('/api/v1/admin/media?search=%25')->assertOk()->assertJsonCount(0, 'data');
});

it('ignores the store switcher, because the library is shared', function () {
    $media = Media::factory()->create();

    getJson('/api/v1/admin/media', ['X-Store-Id' => (string) Store::factory()->create()->id])
        ->assertOk()
        ->assertJsonPath('data.*.id', [$media->id]);
});

it('edits the alt text and the focal point', function () {
    $media = Media::factory()->create(['alt' => 'Stary']);

    patchJson("/api/v1/admin/media/{$media->id}", ['alt' => '  Nowy opis  ', 'focal_point' => ['x' => 30, 'y' => 70]])
        ->assertOk()
        ->assertJsonPath('data.alt', 'Nowy opis')
        ->assertJsonPath('data.focal_point', ['x' => 30, 'y' => 70]);

    patchJson("/api/v1/admin/media/{$media->id}", ['focal_point' => null])
        ->assertOk()
        ->assertJsonPath('data.alt', 'Nowy opis')
        ->assertJsonPath('data.focal_point', null);

    patchJson("/api/v1/admin/media/{$media->id}", ['alt' => null])->assertOk()->assertJsonPath('data.alt', '');
});

it('validates the edit', function (array $payload, string $field) {
    $media = Media::factory()->create();

    patchJson("/api/v1/admin/media/{$media->id}", $payload)
        ->assertUnprocessable()
        ->assertJsonValidationErrors($field);
})->with([
    'long alt' => [['alt' => str_repeat('a', 256)], 'alt'],
    'focal out of range' => [['focal_point' => ['x' => 101, 'y' => 0]], 'focal_point.x'],
    'focal half' => [['focal_point' => ['y' => 10]], 'focal_point.x'],
    'focal extra key' => [['focal_point' => ['x' => 1, 'y' => 1, 'z' => 1]], 'focal_point'],
]);

it('deletes an unused image with its files', function () {
    $media = Media::factory()->create();
    $variants = array_map(fn ($variant) => $variant->path, $media->variants);
    Storage::disk(Media::ORIGINALS_DISK)->put($media->path, 'x');

    foreach ($variants as $file) {
        Storage::disk(Media::VARIANTS_DISK)->put($file, 'x');
    }

    deleteJson("/api/v1/admin/media/{$media->id}")->assertNoContent();

    expect(Media::query()->whereKey($media->id)->exists())->toBeFalse();
    Storage::disk(Media::ORIGINALS_DISK)->assertMissing($media->path);
    Storage::disk(Media::VARIANTS_DISK)->assertMissing($variants);
});

it('refuses to delete an image used by a product', function () {
    $product = Product::factory()->create(['name' => 'Smok przegubowy']);
    $image = ProductImage::factory()->for($product)->create();

    deleteJson("/api/v1/admin/media/{$image->media_id}")
        ->assertConflict()
        ->assertJsonPath('reason', 'media_in_use')
        ->assertJsonPath('message', fn (string $message): bool => str_contains($message, '„Smok przegubowy”'));

    expect(Media::query()->whereKey($image->media_id)->exists())->toBeTrue();
});

it('deletes an image that only a deleted product used', function () {
    $product = Product::factory()->create();
    $image = ProductImage::factory()->for($product)->create();
    $product->delete();

    deleteJson("/api/v1/admin/media/{$image->media_id}")->assertNoContent();

    expect(ProductImage::query()->whereKey($image->id)->exists())->toBeFalse();
});

it('refuses to delete an image used by a published page, but not by a draft only', function () {
    $store = Store::factory()->create(['name' => 'Zabawki']);
    $published = Media::factory()->create();
    $draftOnly = Media::factory()->create();
    $page = StorePage::factory()->for($store)->create(['draft' => heroWithImage($published->id)]);
    $page->publishDraft();
    $page->draft = heroWithImage($draftOnly->id);
    $page->save();

    deleteJson("/api/v1/admin/media/{$published->id}")
        ->assertConflict()
        ->assertJsonPath('reason', 'media_in_use')
        ->assertJsonPath('message', fn (string $message): bool => str_contains($message, '„home” w sklepie Zabawki'));
    deleteJson("/api/v1/admin/media/{$draftOnly->id}")->assertNoContent();

    expect($page->media()->pluck('media.id')->all())->toBe([$published->id]);
});

it('tracks images of pages when they are saved, published, withdrawn and deleted', function () {
    $store = Store::factory()->create();
    $first = Media::factory()->create();
    $second = Media::factory()->create();
    $usage = fn (StorePage $page): array => DB::table('store_page_media')
        ->where('store_page_id', $page->id)
        ->orderBy('media_id')
        ->get(['media_id', 'in_draft', 'in_published'])
        ->map(fn (object $row): array => array_values((array) $row))
        ->all();

    $page = StorePage::factory()->for($store)->create(['draft' => new PageData([
        ['type' => 'Gallery', 'props' => ['id' => 'Gallery-1', 'items' => [['imageId' => $first->id], ['imageId' => 999_999], ['imageId' => '7']]]],
    ])]);
    expect($usage($page))->toBe([[$first->id, true, false]]);

    $page->publishDraft();
    $page->draft = heroWithImage($second->id);
    $page->save();
    expect($usage($page))->toBe([[$first->id, false, true], [$second->id, true, false]]);

    $page->withdraw();
    $page->save();
    expect($usage($page))->toBe([[$second->id, true, false]]);

    $page->delete();
    expect($usage($page))->toBe([]);
});

it('answers 404 for an unknown image', function () {
    getJson('/api/v1/admin/media/999')->assertNotFound();
    deleteJson('/api/v1/admin/media/abc')->assertNotFound();
});
