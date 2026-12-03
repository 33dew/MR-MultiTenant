<?php

use App\Auth\Actions\RegisterCustomer;
use App\Mail\CustomerWelcome;
use App\Models\Customer;
use App\Models\Store;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\PersonalAccessToken;

use function Pest\Laravel\assertDatabaseCount;
use function Pest\Laravel\getJson;
use function Pest\Laravel\postJson;
use function Pest\Laravel\withServerVariables;

beforeEach(function () {
    Mail::fake();
    Store::factory()->primary()->withDomain('main.test')->create(['slug' => 'main', 'name' => 'Druk 3D']);
    Store::factory()->withDomain('niche.test')->create(['slug' => 'niche', 'name' => 'Zabawki', 'locale' => 'en']);
});

/**
 * @param  array<string, mixed>  $overrides
 * @return array<string, mixed>
 */
function registration(array $overrides = []): array
{
    return [
        'email' => 'Anna.Nowak@Example.com',
        'password' => 'sekretne-haslo',
        'password_confirmation' => 'sekretne-haslo',
        'first_name' => 'Anna',
        'last_name' => 'Nowak',
        ...$overrides,
    ];
}

/** @return array<string, string> */
function storefront(string $host, ?string $token = null): array
{
    return array_filter([
        'X-Store-Domain' => $host,
        'Authorization' => $token === null ? null : "Bearer {$token}",
    ]);
}

function loginToken(string $host, string $email = 'anna.nowak@example.com', string $password = 'sekretne-haslo'): string
{
    $token = postJson('/api/v1/auth/login', ['email' => $email, 'password' => $password], storefront($host))
        ->assertOk()
        ->json('data.token');

    return is_string($token) ? $token : '';
}

it('registers a customer in the current store', function () {
    $response = postJson('/api/v1/auth/register', registration(), storefront('niche.test'))
        ->assertCreated()
        ->assertJsonPath('data.token_type', 'Bearer')
        ->assertJsonPath('data.customer.email', 'anna.nowak@example.com')
        ->assertJsonPath('data.customer.first_name', 'Anna');

    $customer = Customer::query()->sole();
    $plainTextToken = $response->json('data.token');
    $token = PersonalAccessToken::findToken(is_string($plainTextToken) ? $plainTextToken : '');

    expect($customer->registeredStore?->slug)->toBe('niche')
        ->and(Hash::check('sekretne-haslo', $customer->password))->toBeTrue()
        ->and($token?->tokenable?->is($customer))->toBeTrue()
        ->and($token?->name)->toBe('storefront:niche')
        ->and($token?->abilities)->toBe(['customer'])
        ->and($token?->expires_at?->isAfter(now()->addDays(29)))->toBeTrue();
});

it('queues a welcome mail in the language of the store', function () {
    postJson('/api/v1/auth/register', registration(), storefront('niche.test'))->assertCreated();

    Mail::assertQueued(CustomerWelcome::class, fn (CustomerWelcome $mail): bool => $mail->hasTo('anna.nowak@example.com')
        && $mail->storeName === 'Zabawki'
        && $mail->storeUrl === 'http://niche.test'
        && $mail->locale === 'en');
    Mail::assertQueuedCount(1);
});

it('validates the registration', function (array $overrides, string $field) {
    /** @var array<string, mixed> $overrides */
    postJson('/api/v1/auth/register', registration($overrides), storefront('main.test'))
        ->assertUnprocessable()
        ->assertJsonValidationErrors($field);

    Mail::assertNothingQueued();
})->with([
    'short password' => [['password' => 'krotkie', 'password_confirmation' => 'krotkie'], 'password'],
    'unconfirmed password' => [['password_confirmation' => 'inne-haslo'], 'password'],
    'invalid email' => [['email' => 'not-an-email'], 'email'],
    'missing name' => [['first_name' => ''], 'first_name'],
    'invalid phone' => [['phone' => 'call me'], 'phone'],
    'password over 72 bytes' => [['password' => str_repeat('ż', 37), 'password_confirmation' => str_repeat('ż', 37)], 'password'],
    'null byte in password' => [['password' => "sekretne\0haslo", 'password_confirmation' => "sekretne\0haslo"], 'password'],
]);

it('stores a hash-shaped password as a password', function () {
    $password = Hash::make('inne-haslo');

    postJson('/api/v1/auth/register', registration(['password' => $password, 'password_confirmation' => $password]), storefront('main.test'))
        ->assertCreated();

    loginToken('main.test', password: $password);
});

it('reads credentials from the body only', function () {
    Customer::factory()->create(['email' => 'anna.nowak@example.com', 'password' => 'sekretne-haslo']);

    postJson('/api/v1/auth/login?email=anna.nowak@example.com&password=sekretne-haslo', [], storefront('main.test'))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['email', 'password']);
});

it('turns a concurrent duplicate email into a validation error', function () {
    $register = app(RegisterCustomer::class);
    $profile = ['email' => 'anna.nowak@example.com', 'first_name' => 'Anna', 'last_name' => 'Nowak', 'phone' => null];

    $register(Store::query()->where('slug', 'main')->sole(), $profile, 'sekretne-haslo');
    $register(Store::query()->where('slug', 'niche')->sole(), $profile, 'sekretne-haslo');
})->throws(ValidationException::class);

it('registers the customer even when the welcome mail cannot be queued', function () {
    Exceptions::fake();
    Mail::shouldReceive('to')->andThrow(new RuntimeException('Queue unavailable.'));

    postJson('/api/v1/auth/register', registration(), storefront('main.test'))->assertCreated();

    Exceptions::assertReported(RuntimeException::class);
    assertDatabaseCount('customers', 1);
});

it('rehashes a password hashed with outdated settings', function () {
    $customer = Customer::factory()->create(['email' => 'anna.nowak@example.com']);
    DB::table('customers')->where('id', $customer->id)->update(['password' => password_hash('sekretne-haslo', PASSWORD_BCRYPT, ['cost' => 5])]);

    loginToken('main.test');

    expect(Hash::needsRehash($customer->refresh()->password))->toBeFalse()
        ->and(Hash::check('sekretne-haslo', $customer->password))->toBeTrue();
});

it('keeps one account for all stores', function () {
    postJson('/api/v1/auth/register', registration(), storefront('main.test'))->assertCreated();

    postJson('/api/v1/auth/register', registration(['email' => 'ANNA.NOWAK@example.com']), storefront('niche.test'))
        ->assertUnprocessable()
        ->assertJsonValidationErrors('email');

    assertDatabaseCount('customers', 1);

    foreach (['main.test', 'niche.test'] as $host) {
        getJson('/api/v1/me', storefront($host, loginToken($host)))
            ->assertOk()
            ->assertJsonPath('data.email', 'anna.nowak@example.com');
    }
});

it('names the token after the store of the login', function () {
    Customer::factory()->create(['email' => 'anna.nowak@example.com', 'password' => 'sekretne-haslo']);

    $token = PersonalAccessToken::findToken(loginToken('niche.test'));

    expect($token?->name)->toBe('storefront:niche');
});

it('answers the same for an unknown email and a wrong password', function () {
    Customer::factory()->create(['email' => 'anna.nowak@example.com', 'password' => 'sekretne-haslo']);

    $unknown = postJson('/api/v1/auth/login', ['email' => 'nikt@example.com', 'password' => 'sekretne-haslo'], storefront('main.test'))
        ->assertUnprocessable();
    $wrong = postJson('/api/v1/auth/login', ['email' => 'anna.nowak@example.com', 'password' => 'zle-haslo'], storefront('main.test'))
        ->assertUnprocessable();

    expect($unknown->json())->toBe($wrong->json())
        ->and($wrong->json('errors.email.0'))->toBe(__('auth.failed'));
});

it('locks the login after too many failed attempts', function () {
    Customer::factory()->create(['email' => 'anna.nowak@example.com', 'password' => 'sekretne-haslo']);

    foreach (range(1, 5) as $attempt) {
        postJson('/api/v1/auth/login', ['email' => 'anna.nowak@example.com', 'password' => 'zle-haslo'], storefront('main.test'))
            ->assertUnprocessable();
    }

    postJson('/api/v1/auth/login', ['email' => 'anna.nowak@example.com', 'password' => 'sekretne-haslo'], storefront('main.test'))
        ->assertTooManyRequests()
        ->assertHeader('Retry-After');

    Carbon::setTestNow(now()->addMinutes(2));

    loginToken('main.test');
});

it('resets the failed attempts after a successful login', function () {
    Customer::factory()->create(['email' => 'anna.nowak@example.com', 'password' => 'sekretne-haslo']);

    foreach (range(1, 2) as $round) {
        foreach (range(1, 4) as $attempt) {
            postJson('/api/v1/auth/login', ['email' => 'anna.nowak@example.com', 'password' => 'zle-haslo'], storefront('main.test'))
                ->assertUnprocessable();
        }

        loginToken('main.test');
    }
});

it('limits registrations per client address behind the storefront server', function () {
    withServerVariables(['REMOTE_ADDR' => '172.18.0.5']);
    $fromClient = fn (string $ip): array => [...storefront('main.test'), 'X-Forwarded-For' => $ip];

    foreach (range(1, 10) as $index) {
        postJson('/api/v1/auth/register', registration(['email' => "klient{$index}@example.com"]), $fromClient('203.0.113.10'))
            ->assertCreated();
    }

    postJson('/api/v1/auth/register', registration(['email' => 'klient11@example.com']), $fromClient('203.0.113.10'))
        ->assertTooManyRequests();
    postJson('/api/v1/auth/register', registration(['email' => 'klient12@example.com']), $fromClient('203.0.113.20'))
        ->assertCreated();
});

it('ignores forwarded addresses from untrusted clients', function () {
    withServerVariables(['REMOTE_ADDR' => '198.51.100.7']);

    foreach (range(1, 10) as $index) {
        postJson('/api/v1/auth/register', registration(['email' => "klient{$index}@example.com"]), [...storefront('main.test'), 'X-Forwarded-For' => "203.0.113.{$index}"])
            ->assertCreated();
    }

    postJson('/api/v1/auth/register', registration(['email' => 'klient11@example.com']), [...storefront('main.test'), 'X-Forwarded-For' => '203.0.113.99'])
        ->assertTooManyRequests();
});

it('invalidates the token on logout', function () {
    Customer::factory()->create(['email' => 'anna.nowak@example.com', 'password' => 'sekretne-haslo']);
    $token = loginToken('main.test');

    getJson('/api/v1/me', storefront('main.test', $token))->assertOk();
    postJson('/api/v1/auth/logout', [], ['Authorization' => "Bearer {$token}"])->assertNoContent();

    auth()->forgetGuards();

    getJson('/api/v1/me', storefront('main.test', $token))->assertUnauthorized();
    expect(PersonalAccessToken::findToken($token))->toBeNull();
});

it('rejects a missing or expired token', function () {
    Customer::factory()->create(['email' => 'anna.nowak@example.com', 'password' => 'sekretne-haslo']);
    $token = loginToken('main.test');

    getJson('/api/v1/me', storefront('main.test'))->assertUnauthorized();

    Carbon::setTestNow(now()->addDays(31));

    getJson('/api/v1/me', storefront('main.test', $token))->assertUnauthorized();
});
