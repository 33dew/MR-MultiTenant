<?php

use App\Auth\TokenAbility;
use App\Models\Customer;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

pest()->extend(TestCase::class)
    ->use(RefreshDatabase::class)
    ->in('Feature');

pest()->beforeEach(function () {
    actingAsAdmin();
})->in('Feature/Admin');

function actingAsAdmin(?User $user = null): User
{
    $user ??= User::factory()->create();
    Sanctum::actingAs($user, [TokenAbility::Admin->value], TokenAbility::Admin->guard());

    return $user;
}

function customerToken(Customer $customer): string
{
    return $customer->createToken('test', [TokenAbility::Customer->value])->plainTextToken;
}

/** @return array<string, string> */
function storefront(string $host, ?string $token = null): array
{
    return array_filter([
        'X-Store-Domain' => $host,
        'Authorization' => $token === null ? null : "Bearer {$token}",
    ]);
}
