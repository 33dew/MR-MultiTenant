<?php

use App\Models\Customer;
use App\Models\Store;
use App\Models\User;

use function Pest\Laravel\getJson;

beforeEach(function () {
    Store::factory()->primary()->withDomain('main.test')->create();
});

it('rejects a customer token on admin routes', function (string $uri) {
    $token = Customer::factory()->create()->createToken('storefront:main', ['customer'])->plainTextToken;

    getJson($uri, ['Authorization' => "Bearer {$token}"])->assertUnauthorized();
})->with(['/api/v1/admin/me', '/api/v1/admin/stores', '/api/v1/admin/products']);

it('rejects an admin token on customer routes', function () {
    $token = User::factory()->create()->createToken('admin', ['admin'])->plainTextToken;

    getJson('/api/v1/me', ['X-Store-Domain' => 'main.test', 'Authorization' => "Bearer {$token}"])->assertUnauthorized();
});

it('requires the ability of the token audience', function () {
    $adminWithoutAbility = User::factory()->create()->createToken('admin', ['customer'])->plainTextToken;
    $customerWithoutAbility = Customer::factory()->create()->createToken('storefront:main', ['admin'])->plainTextToken;

    getJson('/api/v1/admin/me', ['Authorization' => "Bearer {$adminWithoutAbility}"])->assertForbidden();
    getJson('/api/v1/me', ['X-Store-Domain' => 'main.test', 'Authorization' => "Bearer {$customerWithoutAbility}"])->assertForbidden();
});
