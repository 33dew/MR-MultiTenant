<?php

use App\Enums\NewsletterSource;
use App\Enums\NewsletterStatus;
use App\Mail\NewsletterConfirmation;
use App\Models\NewsletterSubscription;
use App\Models\Product;
use App\Models\Store;
use App\Newsletter\ConsentContext;
use App\Newsletter\ProcessNewsletterRequest;
use App\Stores\CurrentStore;
use Illuminate\Support\Facades\Mail;

use function Pest\Laravel\assertDatabaseCount;
use function Pest\Laravel\postJson;

beforeEach(function () {
    Mail::fake();
    $store = Store::factory()->withDomain('shop.test')->create(['slug' => 'shop']);
    Product::factory()->inStore($store)->priced(2500)->create(['stock_quantity' => 5, 'sku' => 'OPT-IN-1']);
});

/**
 * @param  array<string, mixed>  $extra
 * @return array<string, mixed>
 */
function optInCheckout(array $extra = []): array
{
    $product = Product::query()->where('sku', 'OPT-IN-1')->sole();
    $cart = postJson('/api/v1/carts', [], storefront('shop.test'))->json('data.id');
    assert(is_string($cart));
    postJson("/api/v1/carts/{$cart}/items", ['product_id' => $product->id, 'quantity' => 1], storefront('shop.test'))->assertOk();

    return [
        'cart_id' => $cart,
        'email' => 'Ewa@Example.com',
        'shipping_address' => ['full_name' => 'Ewa Nowak', 'street' => 'Długa 5', 'city' => 'Gdańsk', 'postal_code' => '80-001', 'country_code' => 'PL'],
        ...$extra,
    ];
}

function optedIn(): NewsletterSubscription
{
    return NewsletterSubscription::query()->withoutGlobalScopes()->sole();
}

it('requests a newsletter subscription for the order email when the shopper opts in at checkout', function () {
    $payload = optInCheckout(['newsletter_consent' => true]);

    postJson('/api/v1/checkout', $payload, storefront('shop.test'))->assertCreated();
    postJson('/api/v1/checkout', $payload, storefront('shop.test'))->assertOk();

    $subscription = optedIn();
    expect($subscription->email)->toBe('ewa@example.com')
        ->and($subscription->status)->toBe(NewsletterStatus::Pending)
        ->and($subscription->source)->toBe(NewsletterSource::Checkout)
        ->and($subscription->events()->sole()->consent_text)->toBe(__('newsletter.consent.1'));
    Mail::assertQueued(NewsletterConfirmation::class, 1);
});

it('does not touch the newsletter when the shopper leaves the checkbox unchecked', function () {
    postJson('/api/v1/checkout', optInCheckout(['newsletter_consent' => false]), storefront('shop.test'))->assertCreated();
    postJson('/api/v1/checkout', optInCheckout(), storefront('shop.test'))->assertCreated();

    assertDatabaseCount('newsletter_subscriptions', 0);
    Mail::assertNotQueued(NewsletterConfirmation::class);
});

it('requests a newsletter subscription when the customer opts in at registration', function () {
    postJson('/api/v1/auth/register', [
        'email' => 'Ola@Example.com',
        'password' => 'sekretne-haslo',
        'password_confirmation' => 'sekretne-haslo',
        'first_name' => 'Ola',
        'last_name' => 'Nowak',
        'newsletter_consent' => true,
    ], storefront('shop.test'))->assertCreated();

    $subscription = optedIn();
    expect($subscription->email)->toBe('ola@example.com')
        ->and($subscription->source)->toBe(NewsletterSource::Registration);
    Mail::assertQueued(NewsletterConfirmation::class, fn (NewsletterConfirmation $mail): bool => $mail->hasTo('ola@example.com'));
});

it('processes a queued request in a worker that has no store of its own', function () {
    $store = Store::query()->where('slug', 'shop')->sole();
    app(CurrentStore::class)->clear();

    dispatch_sync(new ProcessNewsletterRequest($store->id, 'worker@example.com', NewsletterSource::Form, new ConsentContext('203.0.113.9')));

    expect(optedIn()->email)->toBe('worker@example.com')
        ->and(app(CurrentStore::class)->has())->toBeFalse();
    Mail::assertQueued(NewsletterConfirmation::class, 1);
});
