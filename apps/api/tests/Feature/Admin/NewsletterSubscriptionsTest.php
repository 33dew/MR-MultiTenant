<?php

use App\Enums\NewsletterEventType;
use App\Models\NewsletterSubscription;
use App\Models\Store;
use App\Newsletter\SubscribersCsv;
use Carbon\CarbonImmutable;

use function Pest\Laravel\get;
use function Pest\Laravel\getJson;
use function Pest\Laravel\travelTo;

beforeEach(function () {
    travelTo(CarbonImmutable::parse('2026-12-05 12:00'));
});

function newsletterUrl(Store $store, string $suffix = ''): string
{
    return "/api/v1/admin/stores/{$store->id}/newsletter/subscriptions{$suffix}";
}

it('lists the subscribers of the store in the path, newest first, with status and search filters', function () {
    $store = Store::factory()->create();
    NewsletterSubscription::factory()->for($store)->confirmed()->create(['email' => 'anna@example.com']);
    NewsletterSubscription::factory()->for($store)->create(['email' => 'bartek@example.com']);
    NewsletterSubscription::factory()->for($store)->unsubscribed()->create(['email' => 'celina@example.com']);
    NewsletterSubscription::factory()->for(Store::factory())->confirmed()->create(['email' => 'obcy@example.com']);

    getJson(newsletterUrl($store))
        ->assertOk()
        ->assertJsonPath('data.*.email', ['celina@example.com', 'bartek@example.com', 'anna@example.com'])
        ->assertJsonPath('data.2.status', 'confirmed')
        ->assertJsonPath('data.2.source', 'form')
        ->assertJsonPath('meta.total', 3)
        ->assertJsonPath('counts', ['pending' => 1, 'confirmed' => 1, 'unsubscribed' => 1])
        ->assertJsonMissingPath('data.0.confirm_token_hash');

    getJson(newsletterUrl($store, '?status=confirmed'))
        ->assertOk()
        ->assertJsonPath('data.*.email', ['anna@example.com']);

    getJson(newsletterUrl($store, '?search=BART'))
        ->assertOk()
        ->assertJsonPath('counts', ['pending' => 1, 'confirmed' => 0, 'unsubscribed' => 0])
        ->assertJsonPath('data.*.email', ['bartek@example.com']);

    getJson(newsletterUrl($store, '?status=nieznany'))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['status']);
});

it('exports the filtered subscribers with their consent record as CSV', function () {
    $store = Store::factory()->create(['slug' => 'zabawki']);
    $anna = NewsletterSubscription::factory()->for($store)->confirmed()->create(['email' => 'anna@example.com']);
    $request = $anna->events()->create(['type' => NewsletterEventType::Requested, 'consent_version' => 3, 'consent_text' => 'Zgoda, "tak"', 'ip_address' => '203.0.113.1']);
    $anna->events()->create(['type' => NewsletterEventType::Confirmed, 'request_event_id' => $request->id, 'consent_version' => 3, 'consent_text' => 'Zgoda, "tak"', 'ip_address' => '203.0.113.2']);
    NewsletterSubscription::factory()->for($store)->create(['email' => 'bartek@example.com']);
    NewsletterSubscription::factory()->for(Store::factory())->confirmed()->create(['email' => 'obcy@example.com']);

    $response = get(newsletterUrl($store, '/export?status=confirmed'))
        ->assertOk()
        ->assertHeader('Content-Type', 'text/csv; charset=UTF-8')
        ->assertDownload('newsletter-zabawki-2026-12-05.csv');

    $lines = explode("\n", trim((string) $response->streamedContent()));

    expect($lines)->toHaveCount(2)
        ->and($lines[0])->toBe("\u{FEFF}".implode(',', SubscribersCsv::HEADER))
        ->and($lines[1])->toBe('anna@example.com,confirmed,form,2026-12-05T12:00:00+00:00,2026-12-05T12:00:00+00:00,,3,"Zgoda, ""tak""",203.0.113.1,203.0.113.2');
});

it('exports the consent of the current cycle, not a confirmation from before an unsubscribe', function () {
    $store = Store::factory()->create(['slug' => 'zabawki']);
    $anna = NewsletterSubscription::factory()->for($store)->create(['email' => 'anna@example.com']);
    $old = $anna->events()->create(['type' => NewsletterEventType::Requested, 'consent_version' => 1, 'consent_text' => 'Stara zgoda', 'ip_address' => '203.0.113.1']);
    $anna->events()->create(['type' => NewsletterEventType::Confirmed, 'request_event_id' => $old->id, 'consent_version' => 1, 'consent_text' => 'Stara zgoda', 'ip_address' => '203.0.113.2']);
    $anna->events()->create(['type' => NewsletterEventType::Unsubscribed, 'ip_address' => '203.0.113.3']);
    $anna->events()->create(['type' => NewsletterEventType::Requested, 'consent_version' => 2, 'consent_text' => 'Nowa zgoda', 'ip_address' => '203.0.113.4']);

    $lines = explode("\n", trim((string) get(newsletterUrl($store, '/export'))->assertOk()->streamedContent()));

    expect($lines[1])->toEndWith(',2,"Nowa zgoda",203.0.113.4,');
});

it('neutralises spreadsheet formulas in exported cells', function () {
    expect(SubscribersCsv::cell('=HYPERLINK("x")'))->toBe("'=HYPERLINK(\"x\")")
        ->and(SubscribersCsv::cell('+48 600'))->toBe("'+48 600")
        ->and(SubscribersCsv::cell('-1'))->toBe("'-1")
        ->and(SubscribersCsv::cell('@SUM(A1)'))->toBe("'@SUM(A1)")
        ->and(SubscribersCsv::cell('anna@example.com'))->toBe('anna@example.com')
        ->and(SubscribersCsv::cell(null))->toBe('');
});

it('is only for admins', function () {
    $store = Store::factory()->create();
    app('auth')->forgetGuards();

    getJson(newsletterUrl($store))->assertUnauthorized();
    getJson(newsletterUrl($store, '/export'))->assertUnauthorized();
});
