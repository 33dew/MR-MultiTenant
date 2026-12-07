<?php

use App\Enums\LegalDocumentType;
use App\Models\LegalDocument;
use App\Models\Order;
use App\Models\Product;
use App\Models\Store;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Mail;

use function Pest\Laravel\getJson;
use function Pest\Laravel\postJson;
use function Pest\Laravel\travelTo;

beforeEach(function () {
    Mail::fake();
    travelTo(CarbonImmutable::parse('2026-12-05 12:00', 'Europe/Warsaw'));
    $store = Store::factory()->withDomain('shop.test')->create(['slug' => 'shop']);
    Product::factory()->inStore($store)->priced(2500)->create(['stock_quantity' => 5, 'sku' => 'LEGAL-1']);
});

/**
 * @param  array<string, mixed>  $extra
 * @return array<string, mixed>
 */
function acceptanceCheckout(array $extra = []): array
{
    $product = Product::query()->where('sku', 'LEGAL-1')->sole();
    $cart = postJson('/api/v1/carts', [], storefront('shop.test'))->json('data.id');
    assert(is_string($cart));
    postJson("/api/v1/carts/{$cart}/items", ['product_id' => $product->id, 'quantity' => 1], storefront('shop.test'))->assertOk();

    return [
        'cart_id' => $cart,
        'email' => 'anna@example.com',
        'shipping_address' => ['full_name' => 'Anna Nowak', 'street' => 'Długa 5', 'city' => 'Gdańsk', 'postal_code' => '80-001', 'country_code' => 'PL'],
        ...$extra,
    ];
}

it('requires accepting the terms and the privacy policy when the store has them', function () {
    LegalDocument::factory()->for(legalStore())->create();

    postJson('/api/v1/checkout', acceptanceCheckout(), storefront('shop.test'))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['accept_terms']);

    postJson('/api/v1/checkout', acceptanceCheckout(['accept_terms' => false]), storefront('shop.test'))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['accept_terms']);

    expect(Order::query()->withoutGlobalScopes()->count())->toBe(0);
});

it('records the versions in force that the customer accepted', function () {
    $terms = LegalDocument::factory()->for(legalStore())->version(2, CarbonImmutable::parse('2026-11-01', 'Europe/Warsaw'))->create();
    LegalDocument::factory()->for(legalStore())->version(3, CarbonImmutable::parse('2026-12-20', 'Europe/Warsaw'))->create();
    $privacy = LegalDocument::factory()->for(legalStore())->ofType(LegalDocumentType::Privacy)->create();

    postJson('/api/v1/checkout', acceptanceCheckout([
        'accept_terms' => true,
        'accepted_terms_id' => $terms->id,
        'accepted_privacy_id' => $privacy->id,
    ]), storefront('shop.test'))->assertCreated();

    $order = Order::query()->withoutGlobalScopes()->sole();
    expect($order->accepted_terms_id)->toBe($terms->id)
        ->and($order->accepted_privacy_id)->toBe($privacy->id);

    actingAsAdmin();
    getJson("/api/v1/admin/orders/{$order->id}")
        ->assertOk()
        ->assertJsonPath('data.accepted_documents.*.type', ['terms', 'privacy'])
        ->assertJsonPath('data.accepted_documents.0.version', 2);
});

it('refuses the order when a document changed after the customer saw it', function () {
    $seen = LegalDocument::factory()->for(legalStore())->version(1, CarbonImmutable::parse('2026-11-01', 'Europe/Warsaw'))->create();
    $payload = acceptanceCheckout(['accept_terms' => true, 'accepted_terms_id' => $seen->id]);
    $current = LegalDocument::factory()->for(legalStore())->version(2, CarbonImmutable::parse('2026-12-05', 'Europe/Warsaw'))->create();

    postJson('/api/v1/checkout', $payload, storefront('shop.test'))
        ->assertConflict()
        ->assertJsonPath('reason', 'legal_acceptance_outdated');

    expect(Order::query()->withoutGlobalScopes()->count())->toBe(0);

    postJson('/api/v1/checkout', [...$payload, 'accepted_terms_id' => $current->id], storefront('shop.test'))->assertCreated();

    expect(Order::query()->withoutGlobalScopes()->sole()->accepted_terms_id)->toBe($current->id);
});

it('refuses an acceptance without the versions the customer saw', function () {
    LegalDocument::factory()->for(legalStore())->create();

    postJson('/api/v1/checkout', acceptanceCheckout(['accept_terms' => true]), storefront('shop.test'))
        ->assertConflict()
        ->assertJsonPath('reason', 'legal_acceptance_outdated');
});

it('reads the acceptance from the body only, never from the query string', function () {
    $terms = LegalDocument::factory()->for(legalStore())->create();
    $payload = acceptanceCheckout(['accepted_terms_id' => $terms->id]);

    postJson('/api/v1/checkout?accept_terms=1', $payload, storefront('shop.test'))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['accept_terms']);

    expect(Order::query()->withoutGlobalScopes()->count())->toBe(0);
});

it('does not ask for acceptance in a store without terms or a privacy policy', function () {
    LegalDocument::factory()->for(legalStore())->ofType(LegalDocumentType::Contact)->create();

    postJson('/api/v1/checkout', acceptanceCheckout(), storefront('shop.test'))->assertCreated();

    expect(Order::query()->withoutGlobalScopes()->sole()->accepted_terms_id)->toBeNull();
});
