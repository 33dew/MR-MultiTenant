<?php

use App\Carts\Actions\ChangeCartItems;
use App\Carts\CartClosed;
use App\Mail\OrderConfirmation;
use App\Models\Address;
use App\Models\Cart;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Product;
use App\Models\Store;
use App\Orders\Actions\PlaceOrder;
use App\Orders\CheckoutDetails;
use App\Orders\ShippingAddress;
use App\Stores\CurrentStore;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

use function Pest\Laravel\assertDatabaseCount;
use function Pest\Laravel\getJson;
use function Pest\Laravel\patchJson;
use function Pest\Laravel\postJson;
use function Pest\Laravel\travelTo;

beforeEach(function () {
    Mail::fake();
    Store::factory()->withDomain('main.test')->create(['slug' => 'main', 'name' => 'Druk 3D', 'order_number_prefix' => 'DRUK']);
    Store::factory()->withDomain('niche.test')->create(['slug' => 'niche', 'name' => 'Zabawki', 'order_number_prefix' => 'ZAB']);
});

function shopStore(string $slug): Store
{
    return Store::query()->where('slug', $slug)->sole();
}

/** @param  array<int, int>  $quantities */
function filledCart(string $host, array $quantities, ?string $token = null): string
{
    $cart = postJson('/api/v1/carts', [], storefront($host, $token))->json('data.id');
    assert(is_string($cart));

    foreach ($quantities as $productId => $quantity) {
        postJson("/api/v1/carts/{$cart}/items", ['product_id' => $productId, 'quantity' => $quantity], storefront($host, $token))->assertOk();
    }

    return $cart;
}

/** @return array<string, string> */
function guestAddress(): array
{
    return [
        'full_name' => 'Anna Nowak',
        'street' => 'ul. Długa 5',
        'city' => 'Gdańsk',
        'postal_code' => '80-001',
        'country_code' => 'PL',
    ];
}

/** @return array<string, mixed> */
function guestCheckout(string $cart): array
{
    return ['cart_id' => $cart, 'email' => 'Anna@Example.com', 'shipping_address' => guestAddress()];
}

it('places an order that clears the cart, sends the mail and shows up in the admin', function () {
    $product = Product::factory()->inStore(shopStore('main'))->priced(4999)->create(['stock_quantity' => 10, 'name' => 'Wazon']);
    $cart = filledCart('main.test', [$product->id => 2]);

    $number = postJson('/api/v1/checkout', guestCheckout($cart), storefront('main.test'))
        ->assertCreated()
        ->assertJsonPath('data.status', 'pending')
        ->assertJsonPath('data.email', 'anna@example.com')
        ->assertJsonPath('data.subtotal', ['amount' => 9998, 'currency' => 'PLN'])
        ->assertJsonPath('data.shipping', ['amount' => 1499, 'currency' => 'PLN'])
        ->assertJsonPath('data.total', ['amount' => 11497, 'currency' => 'PLN'])
        ->assertJsonPath('data.items.0.name', 'Wazon')
        ->assertJsonPath('data.items.0.quantity', 2)
        ->assertJsonPath('data.shipping_address.city', 'Gdańsk')
        ->json('data.number');

    expect($number)->toBe('DRUK-'.now()->year.'-000001')
        ->and($product->refresh()->stock_quantity)->toBe(8);

    getJson("/api/v1/carts/{$cart}", storefront('main.test'))->assertNotFound();
    assertDatabaseCount('cart_items', 0);

    Mail::assertQueued(OrderConfirmation::class, fn (OrderConfirmation $mail): bool => $mail->hasTo('anna@example.com')
        && $mail->orderNumber === $number
        && $mail->storeName === 'Druk 3D');

    actingAsAdmin();
    $main = shopStore('main');
    $niche = shopStore('niche');

    getJson('/api/v1/admin/orders', ['X-Store-Id' => (string) $main->id])
        ->assertOk()
        ->assertJsonPath('data.0.number', $number)
        ->assertJsonPath('data.0.store.slug', 'main');
    getJson('/api/v1/admin/orders')->assertOk()->assertJsonPath('data.0.number', $number);
    getJson('/api/v1/admin/orders', ['X-Store-Id' => (string) $niche->id])->assertOk()->assertJsonCount(0, 'data');
});

it('numbers orders per store and year', function () {
    $main = Product::factory()->inStore(shopStore('main'))->create(['stock_quantity' => null]);
    $niche = Product::factory()->inStore(shopStore('niche'))->create(['stock_quantity' => null]);

    $place = fn (string $host, int $productId): mixed => postJson('/api/v1/checkout', guestCheckout(filledCart($host, [$productId => 1])), storefront($host))
        ->assertCreated()
        ->json('data.number');

    travelTo(now()->setDate(2026, 12, 31));
    expect($place('main.test', $main->id))->toBe('DRUK-2026-000001')
        ->and($place('main.test', $main->id))->toBe('DRUK-2026-000002')
        ->and($place('niche.test', $niche->id))->toBe('ZAB-2026-000001');

    travelTo(now()->setDate(2027, 1, 1));
    expect($place('main.test', $main->id))->toBe('DRUK-2027-000001');
});

it('returns the same order when a cart is checked out again', function () {
    $product = Product::factory()->inStore(shopStore('main'))->create(['stock_quantity' => 5]);
    $cart = filledCart('main.test', [$product->id => 2]);

    $first = postJson('/api/v1/checkout', guestCheckout($cart), storefront('main.test'))->assertCreated()->json('data.number');
    $second = postJson('/api/v1/checkout', guestCheckout($cart), storefront('main.test'))->assertOk()->json('data.number');

    expect($second)->toBe($first)
        ->and(Order::query()->withoutGlobalScopes()->count())->toBe(1)
        ->and($product->refresh()->stock_quantity)->toBe(3);
    Mail::assertQueuedCount(1);
});

it('rejects changes to a cart that has been checked out', function () {
    $product = Product::factory()->inStore(shopStore('main'))->create(['stock_quantity' => null]);
    $cart = filledCart('main.test', [$product->id => 1]);
    postJson('/api/v1/checkout', guestCheckout($cart), storefront('main.test'))->assertCreated();

    $checkedOut = Cart::query()->withoutGlobalScopes()->findOrFail($cart);
    app(CurrentStore::class)->set(shopStore('main'));

    expect(fn () => app(ChangeCartItems::class)->add($checkedOut, shopStore('main'), $product->id, 1))
        ->toThrow(CartClosed::class);
});

it('rejects an empty cart', function () {
    $cart = filledCart('main.test', []);

    postJson('/api/v1/checkout', guestCheckout($cart), storefront('main.test'))
        ->assertUnprocessable()
        ->assertJsonValidationErrors('cart_id');
});

it('rejects a cart with products that are no longer available', function () {
    $product = Product::factory()->inStore(shopStore('main'))->create(['stock_quantity' => 5]);
    $cart = filledCart('main.test', [$product->id => 3]);
    $product->update(['stock_quantity' => 2]);

    postJson('/api/v1/checkout', guestCheckout($cart), storefront('main.test'))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(["items.{$product->id}" => 'insufficient_stock']);

    expect($product->refresh()->stock_quantity)->toBe(2);
    assertDatabaseCount('orders', 0);
});

it('does not touch the stock of made to order products', function () {
    $product = Product::factory()->inStore(shopStore('main'))->create(['stock_quantity' => null]);

    postJson('/api/v1/checkout', guestCheckout(filledCart('main.test', [$product->id => 50])), storefront('main.test'))->assertCreated();

    expect($product->refresh()->stock_quantity)->toBeNull();
});

it('does not check out a cart of another store', function () {
    $product = Product::factory()->inStore(shopStore('main'))->create(['stock_quantity' => null]);
    $cart = filledCart('main.test', [$product->id => 1]);

    postJson('/api/v1/checkout', guestCheckout($cart), storefront('niche.test'))->assertNotFound();
    postJson('/api/v1/checkout', guestCheckout(Str::uuid()->toString()), storefront('main.test'))->assertNotFound();
});

it('validates guest checkout details', function (array $payload, array $errors) {
    $product = Product::factory()->inStore(shopStore('main'))->create(['stock_quantity' => null]);
    $cart = filledCart('main.test', [$product->id => 1]);

    postJson('/api/v1/checkout', ['cart_id' => $cart, ...$payload], storefront('main.test'))
        ->assertUnprocessable()
        ->assertJsonValidationErrors($errors);
})->with([
    'no email' => [['shipping_address' => guestAddress()], ['email']],
    'no address' => [['email' => 'a@example.com'], ['shipping_address']],
    'saved address as a guest' => [['email' => 'a@example.com', 'address_id' => 1], ['address_id']],
    'incomplete address' => [['email' => 'a@example.com', 'shipping_address' => ['full_name' => 'Anna']], ['shipping_address.street', 'shipping_address.city', 'shipping_address.postal_code', 'shipping_address.country_code']],
    'lowercase country' => [['email' => 'a@example.com', 'shipping_address' => [...guestAddress(), 'country_code' => 'pl']], ['shipping_address.country_code']],
]);

it('lets a customer check out with a saved address and the account email', function () {
    $customer = Customer::factory()->create(['email' => 'jan@example.com', 'phone' => '+48 600 100 200']);
    $address = Address::factory()->for($customer)->create(['city' => 'Kraków']);
    $token = customerToken($customer);
    $product = Product::factory()->inStore(shopStore('main'))->create(['stock_quantity' => null]);
    $cart = filledCart('main.test', [$product->id => 1], $token);

    postJson('/api/v1/checkout', ['cart_id' => $cart, 'address_id' => $address->id], storefront('main.test', $token))
        ->assertCreated()
        ->assertJsonPath('data.email', 'jan@example.com')
        ->assertJsonPath('data.shipping_address.city', 'Kraków')
        ->assertJsonPath('data.shipping_address.phone', '+48 600 100 200');

    expect(Order::query()->withoutGlobalScopes()->sole()->customer_id)->toBe($customer->id);
});

it('keeps the address snapshot when the saved address changes', function () {
    $customer = Customer::factory()->create();
    $address = Address::factory()->for($customer)->create(['city' => 'Kraków']);
    $token = customerToken($customer);
    $product = Product::factory()->inStore(shopStore('main'))->create(['stock_quantity' => null, 'name' => 'Wazon']);
    postJson('/api/v1/checkout', ['cart_id' => filledCart('main.test', [$product->id => 1], $token), 'address_id' => $address->id], storefront('main.test', $token))->assertCreated();

    $address->update(['city' => 'Poznań']);
    $product->update(['name' => 'Wazon XL']);

    $order = Order::query()->withoutGlobalScopes()->with('items')->sole();
    expect($order->shipping_address['city'])->toBe('Kraków')
        ->and($order->items->sole()->name)->toBe('Wazon');
});

it('rejects an address of another customer', function () {
    $customer = Customer::factory()->create();
    $foreign = Address::factory()->create();
    $token = customerToken($customer);
    $product = Product::factory()->inStore(shopStore('main'))->create(['stock_quantity' => null]);

    postJson('/api/v1/checkout', ['cart_id' => filledCart('main.test', [$product->id => 1], $token), 'address_id' => $foreign->id], storefront('main.test', $token))
        ->assertUnprocessable()
        ->assertJsonValidationErrors('address_id');
});

it('assigns a guest cart to the customer who checks it out', function () {
    $customer = Customer::factory()->create();
    $token = customerToken($customer);
    $product = Product::factory()->inStore(shopStore('main'))->create(['stock_quantity' => null]);
    $cart = filledCart('main.test', [$product->id => 1]);

    postJson('/api/v1/checkout', ['cart_id' => $cart, 'shipping_address' => guestAddress()], storefront('main.test', $token))->assertCreated();

    app('auth')->forgetGuards();
    postJson('/api/v1/checkout', guestCheckout($cart), storefront('main.test'))->assertNotFound();
    expect(Order::query()->withoutGlobalScopes()->sole()->customer_id)->toBe($customer->id);
});

it('does not let a guest check out a customer cart', function () {
    $token = customerToken(Customer::factory()->create());
    $product = Product::factory()->inStore(shopStore('main'))->create(['stock_quantity' => null]);
    $cart = filledCart('main.test', [$product->id => 1], $token);

    app('auth')->forgetGuards();
    postJson('/api/v1/checkout', guestCheckout($cart), storefront('main.test'))->assertNotFound();
});

it('reports a failed mail without failing the checkout', function () {
    Mail::shouldReceive('to')->andThrow(new RuntimeException('Queue is down'));
    Exceptions::fake();
    $product = Product::factory()->inStore(shopStore('main'))->create(['stock_quantity' => null]);
    $store = shopStore('main');
    $cart = Cart::factory()->forStore($store)->create();
    $cart->items()->create(['product_id' => $product->id, 'quantity' => 1]);

    $placed = app(CurrentStore::class)->runAs($store, fn () => app(PlaceOrder::class)($store, new CheckoutDetails(
        cartId: $cart->id,
        customer: null,
        email: 'anna@example.com',
        addressId: null,
        shippingAddress: ShippingAddress::fromArray(guestAddress()),
    )));

    expect($placed->wasCreated)->toBeTrue();
    Exceptions::assertReported(RuntimeException::class);
});

it('stores order totals above the 32-bit integer range', function () {
    $product = Product::factory()->inStore(shopStore('main'))->priced(100_000_000)->create(['stock_quantity' => null]);

    postJson('/api/v1/checkout', guestCheckout(filledCart('main.test', [$product->id => 22])), storefront('main.test'))
        ->assertCreated()
        ->assertJsonPath('data.items.0.total.amount', 2_200_000_000)
        ->assertJsonPath('data.total.amount', 2_200_001_499);
});

it('charges shipping for a cart of free products', function () {
    $product = Product::factory()->inStore(shopStore('main'))->priced(0)->create(['stock_quantity' => null]);

    postJson('/api/v1/checkout', guestCheckout(filledCart('main.test', [$product->id => 1])), storefront('main.test'))
        ->assertCreated()
        ->assertJsonPath('data.total.amount', 1499);
});

it('does not reveal a guest order to a retry with another email', function () {
    $product = Product::factory()->inStore(shopStore('main'))->create(['stock_quantity' => null]);
    $cart = filledCart('main.test', [$product->id => 1]);
    postJson('/api/v1/checkout', guestCheckout($cart), storefront('main.test'))->assertCreated();

    postJson('/api/v1/checkout', [...guestCheckout($cart), 'email' => 'someone@example.com'], storefront('main.test'))
        ->assertConflict()
        ->assertJsonMissingPath('data');
});

it('reads the saved address only from the request body', function () {
    $customer = Customer::factory()->create();
    $saved = Address::factory()->for($customer)->create(['city' => 'Kraków']);
    $token = customerToken($customer);
    $product = Product::factory()->inStore(shopStore('main'))->create(['stock_quantity' => null]);
    $cart = filledCart('main.test', [$product->id => 1], $token);

    postJson("/api/v1/checkout?address_id={$saved->id}", ['cart_id' => $cart, 'shipping_address' => guestAddress()], storefront('main.test', $token))
        ->assertCreated()
        ->assertJsonPath('data.shipping_address.city', 'Gdańsk');
});

it('rejects a malformed authorization header instead of checking out as a guest', function () {
    $product = Product::factory()->inStore(shopStore('main'))->create(['stock_quantity' => null]);
    $cart = filledCart('main.test', [$product->id => 1]);

    postJson('/api/v1/checkout', guestCheckout($cart), ['X-Store-Domain' => 'main.test', 'Authorization' => 'Bearer'])->assertUnauthorized();
    postJson('/api/v1/checkout', guestCheckout($cart), ['X-Store-Domain' => 'main.test', 'Authorization' => 'Basic abc'])->assertUnauthorized();
});

it('escapes markdown in customer data of the confirmation mail', function () {
    $product = Product::factory()->inStore(shopStore('main'))->create(['stock_quantity' => null]);
    $cart = filledCart('main.test', [$product->id => 1]);
    postJson('/api/v1/checkout', [
        ...guestCheckout($cart),
        'shipping_address' => [...guestAddress(), 'full_name' => '[Odbierz nagrodę](https://evil.test) ![x](https://evil.test/x.png)'],
    ], storefront('main.test'))->assertCreated();

    $html = '';
    Mail::assertQueued(OrderConfirmation::class, function (OrderConfirmation $mail) use (&$html): bool {
        $html = $mail->render();

        return true;
    });

    expect($html)->not->toContain('href="https://evil.test"')
        ->and($html)->not->toContain('<img src="https://evil.test')
        ->and(html_entity_decode($html))->toContain('[Odbierz nagrodę](https://evil.test)');
});

it('refuses to check out a cart that changed since the given version', function () {
    $product = Product::factory()->inStore(shopStore('main'))->create(['stock_quantity' => null]);
    $cart = filledCart('main.test', [$product->id => 1]);
    $version = getJson("/api/v1/carts/{$cart}", storefront('main.test'))->json('data.version');
    assert(is_int($version));

    patchJson("/api/v1/carts/{$cart}/items/{$product->id}", ['quantity' => 2], storefront('main.test'))->assertOk();

    postJson('/api/v1/checkout', [...guestCheckout($cart), 'cart_version' => $version], storefront('main.test'))
        ->assertConflict()
        ->assertJsonPath('reason', 'cart_changed');
    expect(Order::query()->count())->toBe(0);

    postJson('/api/v1/checkout', [...guestCheckout($cart), 'cart_version' => $version + 1], storefront('main.test'))
        ->assertCreated()
        ->assertJsonPath('data.items.0.quantity', 2);
});

it('accepts the cart version only as a JSON integer', function (mixed $version) {
    $product = Product::factory()->inStore(shopStore('main'))->create(['stock_quantity' => null]);
    $cart = filledCart('main.test', [$product->id => 1]);

    postJson('/api/v1/checkout', [...guestCheckout($cart), 'cart_version' => $version], storefront('main.test'))
        ->assertUnprocessable()
        ->assertJsonValidationErrors('cart_version');
    expect(Order::query()->count())->toBe(0);
})->with([
    'boolean' => [true],
    'numeric string' => ['1'],
    'zero' => [0],
]);

it('names the broken rule in every conflict', function () {
    $product = Product::factory()->inStore(shopStore('main'))->create(['stock_quantity' => null]);
    $cart = filledCart('main.test', [$product->id => 1]);
    postJson('/api/v1/checkout', guestCheckout($cart), storefront('main.test'))->assertCreated();

    postJson("/api/v1/carts/{$cart}/items", ['product_id' => $product->id, 'quantity' => 1], storefront('main.test'))
        ->assertNotFound();
    postJson('/api/v1/checkout', [...guestCheckout($cart), 'email' => 'someone@example.com'], storefront('main.test'))
        ->assertConflict()
        ->assertJson(['reason' => 'cart_checked_out']);
});
