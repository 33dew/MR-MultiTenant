<?php

use App\Enums\NewsletterEventType;
use App\Enums\NewsletterSource;
use App\Enums\NewsletterStatus;
use App\Mail\NewsletterConfirmation;
use App\Mail\NewsletterWelcome;
use App\Models\NewsletterSubscription;
use App\Models\Store;
use App\Newsletter\ConsentContext;
use App\Newsletter\NewsletterOptIn;
use App\Newsletter\NewsletterTokens;
use App\Newsletter\ProcessNewsletterRequest;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;

use function Pest\Laravel\assertDatabaseCount;
use function Pest\Laravel\postJson;
use function Pest\Laravel\travel;
use function Pest\Laravel\travelTo;

function currentConsent(): string
{
    return __('newsletter.consent.1');
}

beforeEach(function () {
    Mail::fake();
    travelTo(CarbonImmutable::parse('2026-12-05 12:00'));
    Store::factory()->withDomain('shop.test')->create(['slug' => 'shop', 'name' => 'Sklep']);
    Store::factory()->withDomain('other.test')->create(['slug' => 'other']);
});

/**
 * @param  array<string, mixed>  $extra
 * @return array<string, mixed>
 */
function subscribePayload(string $email = 'anna@example.com', array $extra = []): array
{
    return ['email' => $email, 'consent' => true, ...$extra];
}

/** @param  array<string, string>  $headers */
function subscribe(string $host = 'shop.test', string $email = 'anna@example.com', array $headers = []): void
{
    postJson('/api/v1/newsletter/subscriptions', subscribePayload($email), [...storefront($host), ...$headers])->assertNoContent();
}

function newsletterSubscription(string $email = 'anna@example.com', string $slug = 'shop'): NewsletterSubscription
{
    return NewsletterSubscription::query()
        ->withoutGlobalScopes()
        ->where('store_id', Store::query()->where('slug', $slug)->sole()->id)
        ->where('email', $email)
        ->sole();
}

function lastConfirmToken(): string
{
    $mail = Mail::queued(NewsletterConfirmation::class)->last();
    assert($mail instanceof NewsletterConfirmation);
    parse_str((string) parse_url($mail->confirmUrl, PHP_URL_QUERY), $query);
    assert(is_string($query['token']));

    return $query['token'];
}

function newsletterShop(): Store
{
    return Store::query()->where('slug', 'shop')->sole();
}

function unsubscribeToken(NewsletterSubscription $subscription): string
{
    return app(NewsletterTokens::class)->unsubscribe($subscription);
}

it('records a pending subscription with the consent and mails a confirmation link', function () {
    postJson('/api/v1/newsletter/subscriptions', subscribePayload(' Anna@Example.com '), [...storefront('shop.test'), 'X-Forwarded-For' => '203.0.113.7'])
        ->assertNoContent();

    $subscription = newsletterSubscription();
    expect($subscription->status)->toBe(NewsletterStatus::Pending)
        ->and($subscription->source)->toBe(NewsletterSource::Form)
        ->and($subscription->confirm_token_expires_at?->equalTo(CarbonImmutable::now()->addHours(48)))->toBeTrue();

    $event = $subscription->events()->sole();
    expect($event->type)->toBe(NewsletterEventType::Requested)
        ->and($event->consent_version)->toBe(1)
        ->and($event->consent_text)->toBe(currentConsent())
        ->and($event->ip_address)->toBe('203.0.113.7');

    Mail::assertQueued(NewsletterConfirmation::class, fn (NewsletterConfirmation $mail): bool => $mail->hasTo('anna@example.com')
        && str_starts_with($mail->confirmUrl, 'http://shop.test/newsletter/potwierdz?token=')
        && $mail->storeName === 'Sklep'
        && $mail->consentText === currentConsent()
        && $mail->expiresInHours === 48);
});

it('records the consent text of the shop, never one sent by the client', function () {
    postJson('/api/v1/newsletter/subscriptions', ['email' => 'anna@example.com', 'consent' => 'Zgadzam się na wszystko'], storefront('shop.test'))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['consent']);

    assertDatabaseCount('newsletter_consent_events', 0);
});

it('queues the same job for new, pending and confirmed addresses', function () {
    Queue::fake();
    NewsletterSubscription::factory()->for(newsletterShop())->confirmed()->create(['email' => 'stala@example.com']);

    $new = postJson('/api/v1/newsletter/subscriptions', subscribePayload('nowa@example.com'), storefront('shop.test'));
    $pending = postJson('/api/v1/newsletter/subscriptions', subscribePayload('nowa@example.com'), storefront('shop.test'));
    $confirmed = postJson('/api/v1/newsletter/subscriptions', subscribePayload('stala@example.com'), storefront('shop.test'));

    expect([$new->status(), $pending->status(), $confirmed->status()])->toBe([204, 204, 204])
        ->and([$pending->getContent(), $confirmed->getContent()])->toBe([$new->getContent(), $new->getContent()]);

    Queue::assertPushed(ProcessNewsletterRequest::class, 3);
    Queue::assertPushed(ProcessNewsletterRequest::class, fn (ProcessNewsletterRequest $job): bool => $job->email === 'stala@example.com'
        && $job->source === NewsletterSource::Form);
});

it('leaves a confirmed address alone in the worker', function () {
    NewsletterSubscription::factory()->for(newsletterShop())->confirmed()->create(['email' => 'stala@example.com']);

    subscribe(email: 'stala@example.com');

    Mail::assertNothingQueued();
    expect(newsletterSubscription('stala@example.com')->events()->count())->toBe(0);
});

it('answers 204 and reports the error when the queue is down', function () {
    Exceptions::fake();
    Queue::shouldReceive('connection')->andThrow(new RuntimeException('Redis is down'));

    subscribe();

    Exceptions::assertReported(RuntimeException::class);
});

it('silently drops submissions with the honeypot filled in', function () {
    postJson('/api/v1/newsletter/subscriptions', subscribePayload(extra: ['website' => 'https://spam.example']), storefront('shop.test'))
        ->assertNoContent();

    assertDatabaseCount('newsletter_subscriptions', 0);
    Mail::assertNothingQueued();
});

it('validates the address and requires the consent', function () {
    postJson('/api/v1/newsletter/subscriptions', ['email' => 'nie-email'], storefront('shop.test'))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['email', 'consent']);
});

it('resends the link that is still valid instead of issuing a new one', function () {
    subscribe();
    $first = lastConfirmToken();
    travel(47)->hours();
    subscribe();

    expect(lastConfirmToken())->toBe($first)
        ->and(newsletterSubscription()->events()->count())->toBe(1);
    Mail::assertQueued(NewsletterConfirmation::class, fn (NewsletterConfirmation $mail): bool => $mail->expiresInHours === 1);

    travel(1)->hours();
    subscribe();

    expect(lastConfirmToken())->not->toBe($first)
        ->and(newsletterSubscription()->events()->count())->toBe(2);
});

it('issues a new link when the consent text changed since the last request', function () {
    subscribe();
    $first = lastConfirmToken();
    config(['shop.newsletter.consent_version' => 2]);
    app('translator')->addLines(['newsletter.consent.2' => 'Nowa treść zgody.'], 'pl');

    subscribe();

    expect(lastConfirmToken())->not->toBe($first)
        ->and(newsletterSubscription()->latestRequest?->consent_text)->toBe('Nowa treść zgody.');
});

it('limits confirmation mails per address across the form, checkout and registration', function () {
    foreach (range(1, 5) as $attempt) {
        subscribe(headers: ['X-Forwarded-For' => "198.51.100.{$attempt}"]);
    }

    subscribe(headers: ['X-Forwarded-For' => '198.51.100.99']);
    app(NewsletterOptIn::class)(newsletterShop(), 'Anna@Example.com', NewsletterSource::Registration, new ConsentContext(null));

    Mail::assertQueuedCount(5);

    travel(1)->hours();
    subscribe();

    Mail::assertQueuedCount(6);
});

it('limits sign-ups per client', function () {
    foreach (range(1, 5) as $attempt) {
        subscribe(email: "inna{$attempt}@example.com", headers: ['X-Forwarded-For' => '192.0.2.1']);
    }

    postJson('/api/v1/newsletter/subscriptions', subscribePayload('inna9@example.com'), [...storefront('shop.test'), 'X-Forwarded-For' => '192.0.2.1'])
        ->assertTooManyRequests();
});

it('confirms the subscription, records the confirmation and mails a welcome with one-click unsubscribe', function () {
    subscribe();
    travel(2)->hours();

    postJson('/api/v1/newsletter/confirm', ['token' => lastConfirmToken()], [...storefront('shop.test'), 'X-Forwarded-For' => '203.0.113.9'])
        ->assertOk()
        ->assertExactJson(['data' => ['status' => 'confirmed']]);

    $subscription = newsletterSubscription();
    expect($subscription->status)->toBe(NewsletterStatus::Confirmed)
        ->and($subscription->confirmed_at?->equalTo(CarbonImmutable::now()))->toBeTrue()
        ->and($subscription->confirm_token)->toBeNull();

    $request = $subscription->latestRequest;
    $confirmation = $request?->confirmation;
    expect($confirmation?->consent_version)->toBe(1)
        ->and($confirmation?->consent_text)->toBe(currentConsent())
        ->and($confirmation?->ip_address)->toBe('203.0.113.9');

    $token = unsubscribeToken($subscription);
    Mail::assertQueued(NewsletterWelcome::class, fn (NewsletterWelcome $mail): bool => $mail->hasTo('anna@example.com')
        && $mail->unsubscribeUrl === 'http://shop.test/newsletter/wypisz?token='.urlencode($token)
        && $mail->headers()->text === [
            'List-Unsubscribe' => '<http://shop.test/newsletter/wypisz/jednym-kliknieciem?token='.urlencode($token).'>',
            'List-Unsubscribe-Post' => 'List-Unsubscribe=One-Click',
        ]);
});

it('treats a repeated confirmation as success without a second welcome', function () {
    subscribe();
    $token = lastConfirmToken();

    postJson('/api/v1/newsletter/confirm', ['token' => $token], storefront('shop.test'))->assertOk();
    postJson('/api/v1/newsletter/confirm', ['token' => $token], storefront('shop.test'))
        ->assertOk()
        ->assertExactJson(['data' => ['status' => 'confirmed']]);

    Mail::assertQueuedCount(2);
    expect(newsletterSubscription()->events()->where('type', NewsletterEventType::Confirmed)->count())->toBe(1);

    travel(48)->hours();

    postJson('/api/v1/newsletter/confirm', ['token' => $token], storefront('shop.test'))->assertNotFound();
});

it('shows the consent a link confirms, and nothing for an expired link', function () {
    subscribe();
    $token = lastConfirmToken();

    postJson('/api/v1/newsletter/consent', ['token' => $token], storefront('shop.test'))
        ->assertOk()
        ->assertExactJson(['data' => ['version' => 1, 'text' => currentConsent()]]);
    postJson('/api/v1/newsletter/consent', ['token' => $token], storefront('other.test'))->assertNotFound();

    travel(48)->hours();

    postJson('/api/v1/newsletter/consent', ['token' => $token], storefront('shop.test'))->assertNotFound();
});

it('rejects expired, replaced, unknown and foreign confirmation links', function () {
    subscribe();
    $first = lastConfirmToken();
    travel(48)->hours();
    subscribe();
    $second = lastConfirmToken();

    postJson('/api/v1/newsletter/confirm', ['token' => $first], storefront('shop.test'))
        ->assertNotFound()
        ->assertJsonPath('message', __('newsletter.invalid_link'));
    postJson('/api/v1/newsletter/confirm', ['token' => 'nieznany'], storefront('shop.test'))->assertNotFound();
    postJson('/api/v1/newsletter/confirm', ['token' => $second], storefront('other.test'))->assertNotFound();

    travel(48)->hours();

    postJson('/api/v1/newsletter/confirm', ['token' => $second], storefront('shop.test'))->assertNotFound();
    expect(newsletterSubscription()->status)->toBe(NewsletterStatus::Pending);
});

it('unsubscribes with the signed link, idempotently, and records it', function () {
    $subscription = NewsletterSubscription::factory()->for(newsletterShop())->confirmed()->create(['email' => 'anna@example.com']);
    $token = unsubscribeToken($subscription);

    postJson('/api/v1/newsletter/unsubscribe', ['token' => $token], [...storefront('shop.test'), 'X-Forwarded-For' => '203.0.113.5'])
        ->assertOk()
        ->assertExactJson(['data' => ['status' => 'unsubscribed']]);
    postJson('/api/v1/newsletter/unsubscribe', ['token' => $token], storefront('shop.test'))
        ->assertOk()
        ->assertExactJson(['data' => ['status' => 'unsubscribed']]);

    $subscription = newsletterSubscription();
    expect($subscription->unsubscribed_at?->equalTo(CarbonImmutable::now()))->toBeTrue();

    $event = $subscription->events()->sole();
    expect($event->type)->toBe(NewsletterEventType::Unsubscribed)
        ->and($event->ip_address)->toBe('203.0.113.5');
});

it('rejects tampered and foreign unsubscribe links', function () {
    $subscription = NewsletterSubscription::factory()->for(newsletterShop())->confirmed()->create();
    $token = unsubscribeToken($subscription);
    $other = NewsletterSubscription::factory()->for(Store::query()->where('slug', 'other')->sole())->confirmed()->create();

    postJson('/api/v1/newsletter/unsubscribe', ['token' => $token], storefront('other.test'))->assertNotFound();
    postJson('/api/v1/newsletter/unsubscribe', ['token' => $other->id.substr($token, strlen((string) $subscription->id))], storefront('other.test'))->assertNotFound();
    $tampered = substr($token, 0, -1).(str_ends_with($token, '0') ? '1' : '0');
    postJson('/api/v1/newsletter/unsubscribe', ['token' => $tampered], storefront('shop.test'))->assertNotFound();
    postJson('/api/v1/newsletter/unsubscribe', ['token' => 'abc'], storefront('shop.test'))->assertNotFound();

    expect(NewsletterSubscription::query()->withoutGlobalScopes()->where('status', NewsletterStatus::Unsubscribed)->count())->toBe(0);
});

it('starts a new consent cycle when the address subscribes again after unsubscribing', function () {
    subscribe();
    postJson('/api/v1/newsletter/confirm', ['token' => lastConfirmToken()], storefront('shop.test'))->assertOk();
    postJson('/api/v1/newsletter/unsubscribe', ['token' => unsubscribeToken(newsletterSubscription())], storefront('shop.test'))->assertOk();

    subscribe();

    $subscription = newsletterSubscription();
    expect($subscription->status)->toBe(NewsletterStatus::Pending)
        ->and($subscription->unsubscribed_at)->toBeNull()
        ->and($subscription->latestRequest?->confirmation)->toBeNull()
        ->and($subscription->events()->pluck('type')->map->value->all())->toBe(['requested', 'confirmed', 'unsubscribed', 'requested']);
    Mail::assertQueued(NewsletterConfirmation::class, 2);
});

it('keeps subscriptions of the same address separate per store', function () {
    subscribe('shop.test');
    subscribe('other.test');

    postJson('/api/v1/newsletter/confirm', ['token' => lastConfirmToken()], storefront('other.test'))->assertOk();

    expect(newsletterSubscription(slug: 'shop')->status)->toBe(NewsletterStatus::Pending)
        ->and(newsletterSubscription(slug: 'other')->status)->toBe(NewsletterStatus::Confirmed);
});

it('encrypts the queued newsletter mails', function () {
    expect(NewsletterWelcome::class)->toImplement(ShouldBeEncrypted::class)
        ->and(NewsletterConfirmation::class)->toImplement(ShouldBeEncrypted::class)
        ->and(ProcessNewsletterRequest::class)->toImplement(ShouldBeEncrypted::class);
});

it('renders the welcome mail with the unsubscribe link', function () {
    $mail = new NewsletterWelcome('Sklep', 'pl', 'http://shop.test', 'http://shop.test/newsletter/wypisz?token=1.abc', 'http://shop.test/newsletter/wypisz/jednym-kliknieciem?token=1.abc');

    $mail->assertSeeInHtml('http://shop.test/newsletter/wypisz?token=1.abc')
        ->assertSeeInText('Wypisz się');
});

it('renders the confirmation mail with the consent, the link and its lifetime', function () {
    $mail = new NewsletterConfirmation('Sklep', 'pl', 'http://shop.test/newsletter/potwierdz?token=abc', 48, 'Treść zgody do potwierdzenia.');

    $mail->assertSeeInHtml('http://shop.test/newsletter/potwierdz?token=abc')
        ->assertSeeInText('Treść zgody do potwierdzenia.')
        ->assertSeeInText('Link jest ważny przez 48 godzin.');
});
