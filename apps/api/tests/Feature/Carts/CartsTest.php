<?php

use App\Carts\Actions\ChangeCartItems;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Customer;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use App\Stores\CurrentStore;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Str;

use function Pest\Laravel\assertDatabaseCount;
use function Pest\Laravel\assertDatabaseMissing;
use function Pest\Laravel\deleteJson;
use function Pest\Laravel\getJson;
use function Pest\Laravel\patchJson;
use function Pest\Laravel\postJson;
use function Pest\Laravel\travel;

beforeEach(function () {
    Store::factory()->withDomain('main.test')->create(['slug' => 'main']);
});

function newCart(?string $token = null): string
{
    $id = postJson('/api/v1/carts', [], storefront('main.test', $token))->assertCreated()->json('data.id');

    return is_string($id) ? $id : '';
}

function cartStore(): Store
{
    return Store::query()->where('slug', 'main')->sole();
}

it('creates an empty guest cart', function () {
    postJson('/api/v1/carts', [], storefront('main.test'))
        ->assertCreated()
        ->assertJsonPath('data.is_guest', true)
        ->assertJsonPath('data.items', [])
        ->assertJsonPath('data.items_count', 0)
        ->assertJsonPath('data.subtotal', ['amount' => 0, 'currency' => 'PLN'])
        ->assertJsonPath('data.shipping', ['amount' => 0, 'currency' => 'PLN'])
        ->assertJsonPath('data.total', ['amount' => 0, 'currency' => 'PLN']);
});

it('adds products and computes totals from current prices', function () {
    $mug = Product::factory()->inStore(cartStore())->priced(2500)->create(['stock_quantity' => null]);
    $lamp = Product::factory()->inStore(cartStore())->priced(10000)->create(['stock_quantity' => 10]);
    $cart = newCart();

    postJson("/api/v1/carts/{$cart}/items", ['product_id' => $mug->id, 'quantity' => 2], storefront('main.test'))->assertOk();
    postJson("/api/v1/carts/{$cart}/items", ['product_id' => $mug->id, 'quantity' => 1], storefront('main.test'))->assertOk();
    postJson("/api/v1/carts/{$cart}/items", ['product_id' => $lamp->id, 'quantity' => 1], storefront('main.test'))
        ->assertOk()
        ->assertJsonPath('data.items_count', 4)
        ->assertJsonPath('data.items.0.product.id', $mug->id)
        ->assertJsonPath('data.items.0.quantity', 3)
        ->assertJsonPath('data.items.0.total', ['amount' => 7500, 'currency' => 'PLN'])
        ->assertJsonPath('data.subtotal.amount', 17500)
        ->assertJsonPath('data.shipping.amount', 1499)
        ->assertJsonPath('data.total.amount', 18999);

    $mug->update(['price' => $mug->price->multiply(2)]);

    getJson("/api/v1/carts/{$cart}", storefront('main.test'))->assertJsonPath('data.subtotal.amount', 25000);
});

it('updates and removes a line', function () {
    $product = Product::factory()->inStore(cartStore())->priced(1000)->create(['stock_quantity' => null]);
    $cart = newCart();
    postJson("/api/v1/carts/{$cart}/items", ['product_id' => $product->id, 'quantity' => 1], storefront('main.test'));

    patchJson("/api/v1/carts/{$cart}/items/{$product->id}", ['quantity' => 5], storefront('main.test'))
        ->assertOk()
        ->assertJsonPath('data.items.0.quantity', 5);

    deleteJson("/api/v1/carts/{$cart}/items/{$product->id}", [], storefront('main.test'))
        ->assertOk()
        ->assertJsonPath('data.items', []);

    patchJson("/api/v1/carts/{$cart}/items/{$product->id}", ['quantity' => 1], storefront('main.test'))->assertNotFound();
});

it('rejects products that cannot be bought in this store', function (string $case) {
    $product = match ($case) {
        'draft' => Product::factory()->draft()->inStore(cartStore())->create(),
        'hidden' => Product::factory()->inStore(cartStore(), visible: false)->create(),
        'another store' => Product::factory()->inStore(Store::factory()->create())->create(),
        'out of stock' => Product::factory()->inStore(cartStore())->create(['stock_quantity' => 0]),
        'deleted' => tap(Product::factory()->inStore(cartStore())->create())->delete(),
        default => Product::factory()->make(['id' => 999999]),
    };

    postJson('/api/v1/carts/'.newCart().'/items', ['product_id' => $product->id, 'quantity' => 1], storefront('main.test'))
        ->assertUnprocessable()
        ->assertJsonValidationErrors('product_id');
})->with(['draft', 'hidden', 'another store', 'out of stock', 'deleted', 'missing']);

it('limits the quantity to the stock of tracked products', function () {
    $tracked = Product::factory()->inStore(cartStore())->create(['stock_quantity' => 3]);
    $madeToOrder = Product::factory()->inStore(cartStore())->create(['stock_quantity' => null]);
    $cart = newCart();

    postJson("/api/v1/carts/{$cart}/items", ['product_id' => $tracked->id, 'quantity' => 2], storefront('main.test'))->assertOk();
    postJson("/api/v1/carts/{$cart}/items", ['product_id' => $tracked->id, 'quantity' => 2], storefront('main.test'))
        ->assertUnprocessable()
        ->assertJsonValidationErrors('quantity');
    patchJson("/api/v1/carts/{$cart}/items/{$tracked->id}", ['quantity' => 3], storefront('main.test'))->assertOk();

    postJson("/api/v1/carts/{$cart}/items", ['product_id' => $madeToOrder->id, 'quantity' => 99], storefront('main.test'))->assertOk();
    postJson("/api/v1/carts/{$cart}/items", ['product_id' => $madeToOrder->id, 'quantity' => 1], storefront('main.test'))
        ->assertUnprocessable()
        ->assertJsonValidationErrors('quantity');
});

it('validates the quantity', function (mixed $quantity) {
    $product = Product::factory()->inStore(cartStore())->create();

    postJson('/api/v1/carts/'.newCart().'/items', ['product_id' => $product->id, 'quantity' => $quantity], storefront('main.test'))
        ->assertUnprocessable()
        ->assertJsonValidationErrors('quantity');
})->with([0, -1, 100, 'two', null]);

it('flags lines that became unavailable and leaves them out of the totals', function () {
    $kept = Product::factory()->inStore(cartStore())->priced(1000)->create(['stock_quantity' => null]);
    $archived = Product::factory()->inStore(cartStore())->priced(5000)->create(['stock_quantity' => 5]);
    $cart = newCart();
    postJson("/api/v1/carts/{$cart}/items", ['product_id' => $kept->id, 'quantity' => 1], storefront('main.test'));
    postJson("/api/v1/carts/{$cart}/items", ['product_id' => $archived->id, 'quantity' => 2], storefront('main.test'));

    $archived->update(['status' => 'archived']);

    getJson("/api/v1/carts/{$cart}", storefront('main.test'))
        ->assertJsonPath('data.items.1.is_available', false)
        ->assertJsonPath('data.items.1.problem', 'unavailable')
        ->assertJsonPath('data.items.0.problem', null)
        ->assertJsonPath('data.subtotal.amount', 1000);
});

it('keeps carts of different stores apart', function () {
    Store::factory()->withDomain('other.test')->create();
    $cart = newCart();

    getJson("/api/v1/carts/{$cart}", storefront('main.test'))->assertOk();
    getJson("/api/v1/carts/{$cart}", storefront('other.test'))->assertNotFound();
});

it('responds with 404 for unknown, malformed or expired carts', function () {
    getJson('/api/v1/carts/'.Str::uuid(), storefront('main.test'))->assertNotFound();
    getJson('/api/v1/carts/not-a-uuid', storefront('main.test'))->assertNotFound();

    $cart = newCart();
    travel(31)->days();

    getJson("/api/v1/carts/{$cart}", storefront('main.test'))->assertNotFound();
});

it('extends the lifetime of a cart on every change', function () {
    $product = Product::factory()->inStore(cartStore())->create(['stock_quantity' => null]);
    $cart = newCart();

    travel(20)->days();
    postJson("/api/v1/carts/{$cart}/items", ['product_id' => $product->id, 'quantity' => 1], storefront('main.test'))->assertOk();
    travel(20)->days();

    getJson("/api/v1/carts/{$cart}", storefront('main.test'))->assertOk();
});

it('gives a signed in customer their open cart and hides it from others', function () {
    $customer = Customer::factory()->create();
    $token = customerToken($customer);

    $cart = newCart($token);

    postJson('/api/v1/carts', [], storefront('main.test', $token))
        ->assertOk()
        ->assertJsonPath('data.id', $cart)
        ->assertJsonPath('data.is_guest', false);

    getJson("/api/v1/carts/{$cart}", storefront('main.test', $token))->assertOk();
    app('auth')->forgetGuards();
    getJson("/api/v1/carts/{$cart}", storefront('main.test'))->assertNotFound();
    getJson("/api/v1/carts/{$cart}", storefront('main.test', customerToken(Customer::factory()->create())))->assertNotFound();
});

it('lets a signed in customer use a guest cart', function () {
    $cart = newCart();

    getJson("/api/v1/carts/{$cart}", storefront('main.test', customerToken(Customer::factory()->create())))->assertOk();
});

it('rejects an invalid token instead of treating the request as a guest', function () {
    $cart = newCart();

    getJson("/api/v1/carts/{$cart}", storefront('main.test', 'invalid-token'))->assertUnauthorized();
    postJson('/api/v1/carts', [], storefront('main.test', 'invalid-token'))->assertUnauthorized();
});

it('rejects an admin token on carts', function () {
    $admin = User::factory()->create();
    $token = $admin->createToken('admin', ['admin'])->plainTextToken;

    postJson('/api/v1/carts', [], storefront('main.test', $token))->assertUnauthorized();
});

it('prunes expired carts of every store', function () {
    $other = Store::factory()->create();
    $expired = Cart::factory()->forStore(cartStore())->expired()->create();
    CartItem::factory()->for($expired)->create();
    Cart::factory()->forStore($other)->expired()->create();
    $open = Cart::factory()->forStore(cartStore())->create();

    Artisan::call('model:prune', ['--model' => [Cart::class]]);

    assertDatabaseMissing('carts', ['id' => $expired->id]);
    assertDatabaseCount('carts', 1);
    assertDatabaseCount('cart_items', 0);
    expect(Cart::query()->withoutGlobalScopes()->sole()->id)->toBe($open->id);
});

it('hides catalogue data of a product that left the store', function () {
    $product = Product::factory()->inStore(cartStore())->priced(1000)->create(['stock_quantity' => null, 'name' => 'Wazon']);
    $cart = newCart();
    postJson("/api/v1/carts/{$cart}/items", ['product_id' => $product->id, 'quantity' => 1], storefront('main.test'));

    $product->stores()->detach();

    getJson("/api/v1/carts/{$cart}", storefront('main.test'))
        ->assertOk()
        ->assertJsonPath('data.items.0.product_id', $product->id)
        ->assertJsonPath('data.items.0.name', 'Wazon')
        ->assertJsonPath('data.items.0.product', null)
        ->assertJsonPath('data.items.0.unit_price', null)
        ->assertJsonPath('data.items.0.problem', 'unavailable')
        ->assertJsonPath('data.shipping.amount', 0);

    deleteJson("/api/v1/carts/{$cart}/items/{$product->id}", [], storefront('main.test'))->assertOk()->assertJsonPath('data.items', []);
});

it('reads cart quantities only from the request body', function () {
    $product = Product::factory()->inStore(cartStore())->create(['stock_quantity' => null]);
    $cart = newCart();

    postJson("/api/v1/carts/{$cart}/items?quantity=50", ['product_id' => $product->id, 'quantity' => 1], storefront('main.test'))
        ->assertOk()
        ->assertJsonPath('data.items.0.quantity', 1);
});

it('does not revive a cart that expired while waiting for the lock', function () {
    $product = Product::factory()->inStore(cartStore())->create(['stock_quantity' => null]);
    $cart = Cart::factory()->forStore(cartStore())->expired()->create();

    expect(fn () => app(CurrentStore::class)->runAs(cartStore(), fn () => app(ChangeCartItems::class)->add($cart, cartStore(), $product->id, 1)))
        ->toThrow(ModelNotFoundException::class);
});

it('rejects a malformed authorization header on carts', function () {
    postJson('/api/v1/carts', [], ['X-Store-Domain' => 'main.test', 'Authorization' => 'Bearer'])->assertUnauthorized();
});

it('returns the same guest cart for the same idempotency key', function () {
    $headers = [...storefront('main.test'), 'Idempotency-Key' => '5d0f7c1e-2b9a-4c3e-8f1d-6a7b8c9d0e1f'];

    $first = postJson('/api/v1/carts', [], $headers)->assertCreated()->json('data.id');

    postJson('/api/v1/carts', [], $headers)->assertOk()->assertJsonPath('data.id', $first);
    postJson('/api/v1/carts', [], [...storefront('main.test'), 'Idempotency-Key' => 'a3c1e2f4-6b8d-4e0a-9c2b-1d3f5a7b9c0e'])
        ->assertCreated()
        ->assertJsonMissingPath('data.idempotency_key');
    expect(Cart::query()->count())->toBe(2);
});

it('scopes the idempotency key to the store', function () {
    Store::factory()->withDomain('other.test')->create();

    $main = postJson('/api/v1/carts', [], [...storefront('main.test'), 'Idempotency-Key' => '0b6f4c1e-7c55-4c1f-9d0a-2f3b6f1c9a10'])->assertCreated()->json('data.id');
    $other = postJson('/api/v1/carts', [], [...storefront('other.test'), 'Idempotency-Key' => '0b6f4c1e-7c55-4c1f-9d0a-2f3b6f1c9a10'])->assertCreated()->json('data.id');

    expect($other)->not->toBe($main);
});

it('opens a new cart for the key once the previous one is checked out or expired', function () {
    $headers = [...storefront('main.test'), 'Idempotency-Key' => '5d0f7c1e-2b9a-4c3e-8f1d-6a7b8c9d0e1f'];
    $first = postJson('/api/v1/carts', [], $headers)->json('data.id');
    Cart::query()->whereKey($first)->update(['checked_out_at' => now()]);

    $second = postJson('/api/v1/carts', [], $headers)->assertCreated()->json('data.id');
    expect($second)->not->toBe($first);

    travel(Cart::lifetimeInDays() + 1)->days();

    $third = postJson('/api/v1/carts', [], $headers)->assertCreated()->json('data.id');
    expect($third)->not->toBe($second)
        ->and(Cart::query()->whereKey($second)->value('idempotency_key'))->toBeNull();
});

it('ignores the idempotency key for a customer, who always gets the open customer cart', function () {
    $token = customerToken(Customer::factory()->create());
    $customerCart = newCart($token);

    postJson('/api/v1/carts', [], [...storefront('main.test', $token), 'Idempotency-Key' => '5d0f7c1e-2b9a-4c3e-8f1d-6a7b8c9d0e1f'])
        ->assertOk()
        ->assertJsonPath('data.id', $customerCart);
});

it('validates the idempotency key', function (string $key) {
    postJson('/api/v1/carts', [], [...storefront('main.test'), 'Idempotency-Key' => $key])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('idempotency_key');
})->with([
    'not a uuid' => ['tab-session-1'],
    'too long' => [str_repeat('a', 256)],
]);

it('stores only a digest of the idempotency key', function () {
    $key = '5d0f7c1e-2b9a-4c3e-8f1d-6a7b8c9d0e1f';
    $cart = postJson('/api/v1/carts', [], [...storefront('main.test'), 'Idempotency-Key' => $key])->json('data.id');

    expect(Cart::query()->whereKey($cart)->value('idempotency_key'))->toBe(hash('sha256', $key));
});

it('bumps the cart version on every change of its items', function () {
    $product = Product::factory()->inStore(cartStore())->create(['stock_quantity' => null]);
    $cart = newCart();

    getJson("/api/v1/carts/{$cart}", storefront('main.test'))->assertJsonPath('data.version', 1);
    postJson("/api/v1/carts/{$cart}/items", ['product_id' => $product->id, 'quantity' => 1], storefront('main.test'))->assertJsonPath('data.version', 2);
    patchJson("/api/v1/carts/{$cart}/items/{$product->id}", ['quantity' => 3], storefront('main.test'))->assertJsonPath('data.version', 3);
    postJson("/api/v1/carts/{$cart}/items", ['product_id' => $product->id + 1000, 'quantity' => 1], storefront('main.test'))->assertUnprocessable();
    deleteJson("/api/v1/carts/{$cart}/items/{$product->id}", [], storefront('main.test'))->assertJsonPath('data.version', 4);
    getJson("/api/v1/carts/{$cart}", storefront('main.test'))->assertJsonPath('data.version', 4);
});
