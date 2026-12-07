<?php

use App\Enums\LegalDocumentType;
use App\Models\LegalDocument;
use App\Models\Store;
use Carbon\CarbonImmutable;

use function Pest\Laravel\getJson;
use function Pest\Laravel\travelTo;

beforeEach(function () {
    travelTo(CarbonImmutable::parse('2026-12-05 23:30', 'Europe/Warsaw'));
    Store::factory()->withDomain('shop.test')->create(['slug' => 'shop']);
    Store::factory()->withDomain('other.test')->create(['slug' => 'other']);
});

function legalStore(string $slug = 'shop'): Store
{
    return Store::query()->where('slug', $slug)->sole();
}

function effective(string $date): CarbonImmutable
{
    return CarbonImmutable::parse($date, 'Europe/Warsaw');
}

it('lists the documents in force in the store, in a fixed order', function () {
    LegalDocument::factory()->for(legalStore())->ofType(LegalDocumentType::Privacy)->create();
    LegalDocument::factory()->for(legalStore())->version(1, effective('2026-01-01'))->create();
    LegalDocument::factory()->for(legalStore())->version(2, effective('2026-12-05'))->create(['title' => 'Regulamin v2']);
    LegalDocument::factory()->for(legalStore())->version(3, effective('2026-12-06'))->create(['title' => 'Regulamin v3']);
    LegalDocument::factory()->for(legalStore())->ofType(LegalDocumentType::Contact)->version(1, effective('2026-12-31'))->create();
    LegalDocument::factory()->for(legalStore('other'))->ofType(LegalDocumentType::Cookies)->create();

    getJson('/api/v1/legal', storefront('shop.test'))
        ->assertOk()
        ->assertJsonPath('data.*.type', ['terms', 'privacy'])
        ->assertJsonPath('data.0.title', 'Regulamin v2')
        ->assertJsonPath('data.0.version', 2);
});

it('shows the version in force with the announced one', function () {
    LegalDocument::factory()->for(legalStore())->version(1, effective('2026-01-01'))->create(['body' => 'Stary']);
    LegalDocument::factory()->for(legalStore())->version(2, effective('2026-12-20'))->create(['body' => 'Nowy']);

    getJson('/api/v1/legal/terms', storefront('shop.test'))
        ->assertOk()
        ->assertJsonPath('data.version', 1)
        ->assertJsonPath('data.html', '<p>Stary</p>')
        ->assertJsonPath('data.upcoming.version', 2)
        ->assertJsonPath('data.upcoming.effective_from', '2026-12-20')
        ->assertJsonPath('data.upcoming.html', '<p>Nowy</p>')
        ->assertJsonMissingPath('data.body');
});

it('announces the next version to take effect, not the newest one', function () {
    LegalDocument::factory()->for(legalStore())->version(1, effective('2026-01-01'))->create();
    LegalDocument::factory()->for(legalStore())->version(2, effective('2026-12-20'))->create();
    LegalDocument::factory()->for(legalStore())->version(3, effective('2027-01-15'))->create();

    getJson('/api/v1/legal/terms', storefront('shop.test'))
        ->assertOk()
        ->assertJsonPath('data.version', 1)
        ->assertJsonPath('data.upcoming.version', 2);
});

it('announces the newest of the versions taking effect on the same day', function () {
    LegalDocument::factory()->for(legalStore())->version(1, effective('2026-01-01'))->create();
    LegalDocument::factory()->for(legalStore())->version(2, effective('2026-12-20'))->create();
    LegalDocument::factory()->for(legalStore())->version(3, effective('2026-12-20'))->create();

    getJson('/api/v1/legal/terms', storefront('shop.test'))
        ->assertOk()
        ->assertJsonPath('data.upcoming.version', 3);
});

it('uses the shop calendar day, not UTC, for the date a version takes effect', function () {
    LegalDocument::factory()->for(legalStore())->version(1, effective('2026-01-01'))->create();
    LegalDocument::factory()->for(legalStore())->version(2, effective('2026-12-06'))->create();

    travelTo(CarbonImmutable::parse('2026-12-06 00:30', 'Europe/Warsaw'));

    getJson('/api/v1/legal/terms', storefront('shop.test'))->assertOk()->assertJsonPath('data.version', 2);
});

it('escapes html and drops unsafe links in the document', function () {
    LegalDocument::factory()->for(legalStore())->create([
        'body' => "<img src=x onerror=alert(1)>\n\n[Kliknij](javascript:alert(1)) i [UOKiK](https://uokik.gov.pl)",
    ]);

    $html = getJson('/api/v1/legal/terms', storefront('shop.test'))->assertOk()->json('data.html');

    expect($html)->toBe("&lt;img src=x onerror=alert(1)&gt;\n<p><a>Kliknij</a> i <a href=\"https://uokik.gov.pl\">UOKiK</a></p>");
});

it('answers 404 for a document that is missing, announced only or from another store', function () {
    LegalDocument::factory()->for(legalStore())->version(1, effective('2026-12-24'))->create();
    LegalDocument::factory()->for(legalStore('other'))->ofType(LegalDocumentType::Privacy)->create();

    getJson('/api/v1/legal/terms', storefront('shop.test'))->assertNotFound();
    getJson('/api/v1/legal/privacy', storefront('shop.test'))->assertNotFound();
    getJson('/api/v1/legal/regulamin', storefront('shop.test'))->assertNotFound();
});
