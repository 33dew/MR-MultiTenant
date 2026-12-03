<?php

use App\Models\Order;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;

use function Pest\Laravel\getJson;
use function Pest\Laravel\patchJson;
use function Pest\Laravel\postJson;

it('answers the storefront in the language of the store', function (string $locale, string $required, string $unavailable) {
    Store::factory()->withDomain('shop.test')->create(['locale' => $locale]);
    $cart = postJson('/api/v1/carts', [], storefront('shop.test'))->json('data.id');
    assert(is_string($cart));
    $hidden = Product::factory()->draft()->create();

    postJson("/api/v1/carts/{$cart}/items", ['product_id' => $hidden->id], storefront('shop.test'))
        ->assertUnprocessable()
        ->assertJsonPath('errors.quantity.0', $required);
    postJson("/api/v1/carts/{$cart}/items", ['product_id' => $hidden->id, 'quantity' => 1], storefront('shop.test'))
        ->assertJsonPath('errors.product_id.0', $unavailable);
})->with([
    'polish' => ['pl', 'Pole ilość jest wymagane.', 'Ten produkt nie jest dostępny w tym sklepie.'],
    'regional polish' => ['pl-PL', 'Pole ilość jest wymagane.', 'Ten produkt nie jest dostępny w tym sklepie.'],
    'english' => ['en', 'The quantity field is required.', 'This product is not available in this store.'],
]);

it('answers the admin in Polish whatever the browser prefers', function () {
    actingAsAdmin();
    $order = Order::factory()->forStore(Store::factory()->create())->create();

    getJson('/api/v1/admin/categories', ['Accept-Language' => 'en-US,en;q=0.9'])
        ->assertBadRequest()
        ->assertJsonPath('message', 'Wybierz sklep nagłówkiem X-Store-Id.');
    patchJson("/api/v1/admin/orders/{$order->id}/status", ['status' => 'lost'], ['Accept-Language' => 'en'])
        ->assertJsonPath('errors.status.0', 'Wybrana wartość pola status jest nieprawidłowa.');
});

it('answers a failed admin login in Polish', function () {
    User::factory()->create(['email' => 'admin@example.com']);

    postJson('/api/v1/admin/auth/login', ['email' => 'admin@example.com', 'password' => 'wrong-password'])
        ->assertUnprocessable()
        ->assertJsonPath('errors.email.0', 'Nieprawidłowy adres e-mail lub hasło.');
});

it('answers the admin in Polish when a store has no primary domain', function () {
    actingAsAdmin();
    Store::factory()->primary()->create();

    postJson('/api/v1/admin/stores', [
        'slug' => 'nowy',
        'name' => 'Nowy',
        'order_number_prefix' => 'NOWY',
        'domains' => [['host' => 'nowy.test', 'is_primary' => false]],
    ])->assertUnprocessable()->assertJsonPath('errors.domains.0', 'Dokładnie jedna domena musi być główna.');
});

it('locks the admin login with a Polish message and a retry hint', function () {
    User::factory()->create(['email' => 'admin@example.com']);

    foreach (range(1, 5) as $attempt) {
        postJson('/api/v1/admin/auth/login', ['email' => 'admin@example.com', 'password' => 'wrong-password'])->assertUnprocessable();
    }

    $response = postJson('/api/v1/admin/auth/login', ['email' => 'admin@example.com', 'password' => 'wrong-password'])
        ->assertTooManyRequests()
        ->assertHeader('Retry-After');

    expect($response->json('message'))->toStartWith('Zbyt wiele prób logowania. Spróbuj ponownie za ');
});

it('answers a missing token in Polish', function () {
    getJson('/api/v1/admin/me')
        ->assertUnauthorized()
        ->assertJsonPath('message', 'Brak poprawnego tokenu. Zaloguj się ponownie.');
});
