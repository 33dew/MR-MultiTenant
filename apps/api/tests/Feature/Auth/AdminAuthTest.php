<?php

use App\Models\User;
use Laravel\Sanctum\PersonalAccessToken;

use function Pest\Laravel\getJson;
use function Pest\Laravel\json;
use function Pest\Laravel\postJson;

beforeEach(function () {
    User::factory()->create(['email' => 'admin@multitenant.localhost', 'password' => 'password']);
});

function adminToken(): string
{
    $token = postJson('/api/v1/admin/auth/login', ['email' => 'admin@multitenant.localhost', 'password' => 'password'])
        ->assertOk()
        ->assertJsonPath('data.user.email', 'admin@multitenant.localhost')
        ->json('data.token');

    return is_string($token) ? $token : '';
}

it('logs an admin in with an admin token', function () {
    $token = PersonalAccessToken::findToken(adminToken());

    expect($token?->tokenable)->toBeInstanceOf(User::class)
        ->and($token?->name)->toBe('admin')
        ->and($token?->abilities)->toBe(['admin'])
        ->and($token?->expires_at?->isBefore(now()->addDay()))->toBeTrue();
});

it('answers the same for an unknown email and a wrong password', function () {
    $unknown = postJson('/api/v1/admin/auth/login', ['email' => 'nikt@multitenant.localhost', 'password' => 'password'])->assertUnprocessable();
    $wrong = postJson('/api/v1/admin/auth/login', ['email' => 'admin@multitenant.localhost', 'password' => 'wrong'])->assertUnprocessable();

    expect($unknown->json())->toBe($wrong->json());
});

it('locks the admin login after too many failed attempts', function () {
    foreach (range(1, 5) as $attempt) {
        postJson('/api/v1/admin/auth/login', ['email' => 'admin@multitenant.localhost', 'password' => 'wrong'])->assertUnprocessable();
    }

    postJson('/api/v1/admin/auth/login', ['email' => 'admin@multitenant.localhost', 'password' => 'password'])->assertTooManyRequests();
});

it('protects the admin routes', function (string $method, string $uri) {
    json($method, $uri)->assertUnauthorized();
})->with([
    ['GET', '/api/v1/admin/me'],
    ['GET', '/api/v1/admin/stores'],
    ['POST', '/api/v1/admin/products'],
    ['GET', '/api/v1/admin/categories'],
    ['POST', '/api/v1/admin/auth/logout'],
]);

it('returns the current admin and invalidates the token on logout', function () {
    $token = adminToken();
    $headers = ['Authorization' => "Bearer {$token}"];

    getJson('/api/v1/admin/me', $headers)->assertOk()->assertJsonPath('data.email', 'admin@multitenant.localhost');
    postJson('/api/v1/admin/auth/logout', [], $headers)->assertNoContent();

    auth()->forgetGuards();

    getJson('/api/v1/admin/me', $headers)->assertUnauthorized();
});

it('logs out even when the selected store no longer exists', function () {
    $token = adminToken();

    postJson('/api/v1/admin/auth/logout', [], ['Authorization' => "Bearer {$token}", 'X-Store-Id' => '999999'])->assertNoContent();
});
