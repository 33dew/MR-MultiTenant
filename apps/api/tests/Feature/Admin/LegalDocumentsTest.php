<?php

use App\Enums\LegalDocumentType;
use App\Models\LegalDocument;
use App\Models\Store;
use Carbon\CarbonImmutable;

use function Pest\Laravel\assertDatabaseCount;
use function Pest\Laravel\getJson;
use function Pest\Laravel\postJson;
use function Pest\Laravel\travelTo;

beforeEach(function () {
    travelTo(CarbonImmutable::parse('2026-12-05 12:00', 'Europe/Warsaw'));
});

function legalUrl(Store $store, string $suffix = ''): string
{
    return "/api/v1/admin/stores/{$store->id}/legal{$suffix}";
}

/** @return array<string, mixed> */
function legalPayload(int $version, string $effectiveFrom = '2026-12-05', string $title = 'Regulamin sklepu'): array
{
    return ['title' => $title, 'body' => "## § 1\n\nTreść regulaminu.", 'effective_from' => $effectiveFrom, 'version' => $version];
}

function legalDay(string $date): CarbonImmutable
{
    return CarbonImmutable::parse($date, 'Europe/Warsaw');
}

it('lists every document type of the store in the path with its current and upcoming version', function () {
    $store = Store::factory()->create();
    LegalDocument::factory()->for($store)->version(1, legalDay('2026-01-01'))->create();
    LegalDocument::factory()->for($store)->version(2, legalDay('2026-12-20'))->create();
    LegalDocument::factory()->for(Store::factory())->ofType(LegalDocumentType::Privacy)->create();

    getJson(legalUrl($store))
        ->assertOk()
        ->assertJsonPath('data.*.type', ['terms', 'privacy', 'cookies', 'returns', 'shipping', 'contact'])
        ->assertJsonPath('data.0.current.version', 1)
        ->assertJsonPath('data.0.upcoming.version', 2)
        ->assertJsonPath('data.0.upcoming.effective_from', '2026-12-20')
        ->assertJsonPath('data.1.default_title', 'Polityka prywatności')
        ->assertJsonPath('data.1.current', null);
});

it('publishes versions and keeps the history with the current and the latest one', function () {
    $store = Store::factory()->create();

    postJson(legalUrl($store, '/terms'), legalPayload(0))->assertCreated()->assertJsonPath('data.version', 1);
    postJson(legalUrl($store, '/terms'), legalPayload(1, '2026-12-19', 'Regulamin od 19 grudnia'))->assertCreated()->assertJsonPath('data.version', 2);

    getJson(legalUrl($store, '/terms'))
        ->assertOk()
        ->assertJsonPath('data.current_version', 1)
        ->assertJsonPath('data.latest.version', 2)
        ->assertJsonPath('data.latest.title', 'Regulamin od 19 grudnia')
        ->assertJsonPath('data.latest.body', "## § 1\n\nTreść regulaminu.")
        ->assertJsonPath('data.versions.*.version', [2, 1]);

    getJson(legalUrl($store, '/terms/versions/1'))
        ->assertOk()
        ->assertJsonPath('data.title', 'Regulamin sklepu');
});

it('answers 409 legal_document_changed when another version was published meanwhile', function () {
    $store = Store::factory()->create();
    LegalDocument::factory()->for($store)->version(1, legalDay('2026-01-01'))->create();

    postJson(legalUrl($store, '/terms'), legalPayload(0))
        ->assertConflict()
        ->assertJsonPath('reason', 'legal_document_changed');

    assertDatabaseCount('legal_documents', 1);
});

it('does not take effect in the past or before the version already announced', function () {
    $store = Store::factory()->create();

    postJson(legalUrl($store, '/terms'), legalPayload(0, '2026-12-04'))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['effective_from' => '05.12.2026']);

    LegalDocument::factory()->for($store)->version(1, legalDay('2026-12-20'))->create();

    postJson(legalUrl($store, '/terms'), legalPayload(1, '2026-12-10'))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['effective_from' => '20.12.2026']);

    postJson(legalUrl($store, '/terms'), legalPayload(1, '2026-12-20'))->assertCreated();
});

it('validates the document', function () {
    $store = Store::factory()->create();

    postJson(legalUrl($store, '/terms'), ['title' => str_repeat('a', 161), 'effective_from' => '05.12.2026'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['title', 'body', 'effective_from', 'version']);
});

it('keeps documents of one store away from another', function () {
    $store = Store::factory()->create();
    $other = Store::factory()->create();
    LegalDocument::factory()->for($other)->create();

    getJson(legalUrl($store, '/terms'))->assertOk()->assertJsonPath('data.latest', null)->assertJsonPath('data.versions', []);
    getJson(legalUrl($store, '/terms/versions/1'))->assertNotFound();
    getJson(legalUrl($store, '/unknown'))->assertNotFound();
});

it('renders a safe preview of the markdown', function () {
    postJson('/api/v1/admin/legal/preview', ['body' => "**Uwaga** <script>alert(1)</script>\n\n[link](javascript:alert(1))"])
        ->assertOk()
        ->assertJsonPath('html', "<p><strong>Uwaga</strong> &lt;script&gt;alert(1)&lt;/script&gt;</p>\n<p><a>link</a></p>");
});

it('never changes a saved version', function () {
    $document = LegalDocument::factory()->create();

    expect(fn () => $document->update(['title' => 'Inny']))->toThrow(LogicException::class);
});
