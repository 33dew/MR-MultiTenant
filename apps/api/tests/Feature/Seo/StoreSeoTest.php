<?php

use App\Media\MediaVariant;
use App\Models\Media;
use App\Models\Store;
use App\Models\StoreSeoSettings;
use Illuminate\Support\Facades\Storage;

use function Pest\Laravel\deleteJson;
use function Pest\Laravel\getJson;
use function Pest\Laravel\patchJson;

it('returns default seo settings for a store without any', function () {
    actingAsAdmin();
    $store = Store::factory()->create();

    getJson("/api/v1/admin/stores/{$store->id}/seo")
        ->assertOk()
        ->assertJsonPath('data.title_template', null)
        ->assertJsonPath('data.is_indexable', true)
        ->assertJsonPath('data.organization.social_links', []);
});

it('saves the seo settings of one store', function () {
    actingAsAdmin();
    $store = Store::factory()->create();
    $other = Store::factory()->create();

    patchJson("/api/v1/admin/stores/{$store->id}/seo", [
        'title_template' => '{title} | {store}',
        'meta_description' => 'Wydruki 3D na zamówienie.',
        'is_indexable' => false,
        'organization' => [
            'name' => 'Druk 3D sp. z o.o.',
            'vat_id' => '123-456-32-18',
            'country_code' => 'pl',
            'email' => 'kontakt@example.com',
            'social_links' => ['https://instagram.com/druk3d'],
        ],
    ], ['X-Store-Id' => (string) $other->id])
        ->assertOk()
        ->assertJsonPath('data.title_template', '{title} | {store}')
        ->assertJsonPath('data.is_indexable', false)
        ->assertJsonPath('data.organization.vat_id', '1234563218')
        ->assertJsonPath('data.organization.country_code', 'PL')
        ->assertJsonPath('data.organization.social_links', ['https://instagram.com/druk3d']);

    patchJson("/api/v1/admin/stores/{$store->id}/seo", ['meta_description' => null])
        ->assertOk()
        ->assertJsonPath('data.meta_description', null)
        ->assertJsonPath('data.organization.name', 'Druk 3D sp. z o.o.');

    expect(StoreSeoSettings::query()->withoutGlobalScopes()->where('store_id', $store->id)->count())->toBe(1)
        ->and(StoreSeoSettings::query()->withoutGlobalScopes()->where('store_id', $other->id)->exists())->toBeFalse();
});

it('lists the title template with the stores for the search preview', function () {
    actingAsAdmin();
    $store = Store::factory()->create();
    $plain = Store::factory()->create();

    patchJson("/api/v1/admin/stores/{$store->id}/seo", ['title_template' => '{title} | {store}'])
        ->assertOk();

    $templates = getJson('/api/v1/admin/stores')->assertOk()->collect('data')->pluck('title_template', 'id');

    expect($templates->get($store->id))->toBe('{title} | {store}')
        ->and($templates->has($plain->id))->toBeTrue()
        ->and($templates->get($plain->id))->toBeNull();

    getJson("/api/v1/admin/stores/{$store->id}")
        ->assertOk()
        ->assertJsonPath('data.title_template', '{title} | {store}');
});

it('validates the seo settings', function (array $payload, string $field) {
    actingAsAdmin();
    $store = Store::factory()->create();

    patchJson("/api/v1/admin/stores/{$store->id}/seo", $payload)
        ->assertUnprocessable()
        ->assertJsonValidationErrors($field);
})->with([
    'template without the title' => [['title_template' => 'Sklep {store}'], 'title_template'],
    'image missing from the library' => [['og_image_media_id' => 999_999], 'og_image_media_id'],
    'vat id of a wrong length' => [['organization' => ['vat_id' => '12345']], 'organization.vat_id'],
    'unknown organization field' => [['organization' => ['fax' => '1']], 'organization'],
    'insecure social link' => [['organization' => ['social_links' => ['http://example.com']]], 'organization.social_links.0'],
    'invalid email' => [['organization' => ['email' => 'nope']], 'organization.email'],
]);

it('exposes the seo settings and the canonical url on the storefront', function () {
    $store = Store::factory()->withDomain('shop.test')->create();
    $store->seoSettings()->create([
        'title_template' => '{title} – {store}',
        'is_indexable' => false,
        'organization_name' => 'Firma',
    ]);
    Store::factory()->withDomain('other.test')->create();

    getJson('/api/v1/store', storefront('shop.test'))
        ->assertOk()
        ->assertJsonPath('data.url', 'http://shop.test')
        ->assertJsonPath('data.seo.title_template', '{title} – {store}')
        ->assertJsonPath('data.seo.is_indexable', false)
        ->assertJsonPath('data.seo.organization.name', 'Firma');

    getJson('/api/v1/store', storefront('other.test'))
        ->assertOk()
        ->assertJsonPath('data.seo.title_template', null)
        ->assertJsonPath('data.seo.is_indexable', true);
});

it('uses a library image wide enough for sharing as the default og image', function () {
    actingAsAdmin();
    $store = Store::factory()->withDomain('shop.test')->create();
    $media = Media::factory()->create(['width' => 2400, 'height' => 1260, 'alt' => 'Warsztat']);
    $media->markReady([
        new MediaVariant(400, 210, "{$media->directory()}/400.webp"),
        new MediaVariant(1600, 840, "{$media->directory()}/1600.webp"),
        new MediaVariant(800, 420, "{$media->directory()}/800.webp"),
    ], 2400, 1260);
    $media->save();

    patchJson("/api/v1/admin/stores/{$store->id}/seo", ['og_image_media_id' => $media->id])
        ->assertOk()
        ->assertJsonPath('data.og_image', [
            'id' => $media->id,
            'url' => Storage::disk('public')->url("{$media->directory()}/1600.webp"),
            'width' => 1600,
            'height' => 840,
            'alt' => 'Warsztat',
        ]);

    getJson('/api/v1/store', storefront('shop.test'))
        ->assertJsonPath('data.seo.og_image.width', 1600);

    patchJson("/api/v1/admin/stores/{$store->id}/seo", ['og_image_media_id' => null])
        ->assertOk()
        ->assertJsonPath('data.og_image', null);
});

it('falls back to the largest variant of a small image and refuses one still processing', function () {
    actingAsAdmin();
    $store = Store::factory()->create();
    $small = Media::factory()->create(['width' => 900, 'height' => 600]);
    $pending = Media::factory()->processing()->create(['width' => 1300, 'height' => 700]);

    patchJson("/api/v1/admin/stores/{$store->id}/seo", ['og_image_media_id' => $small->id])
        ->assertJsonPath('data.og_image.url', Storage::disk('public')->url("{$small->directory()}/800.webp"))
        ->assertJsonPath('data.og_image.width', 800);

    patchJson("/api/v1/admin/stores/{$store->id}/seo", ['og_image_media_id' => $pending->id])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('og_image_media_id');
});

it('refuses to delete a library image a store shares', function () {
    actingAsAdmin();
    $store = Store::factory()->create(['name' => 'Auto']);
    $media = Media::factory()->create();
    $store->seoSettings()->create(['og_image_media_id' => $media->id]);

    deleteJson("/api/v1/admin/media/{$media->id}")
        ->assertConflict()
        ->assertJsonPath('reason', 'media_in_use')
        ->assertJsonPath('message', fn (string $message): bool => str_contains($message, 'obraz do udostępnień sklepu Auto'));

    expect(Media::query()->whereKey($media->id)->exists())->toBeTrue();
});
