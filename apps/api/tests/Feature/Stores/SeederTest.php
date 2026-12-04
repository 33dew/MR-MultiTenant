<?php

use App\Enums\ThemePreset;
use App\Models\Customer;
use App\Models\Store;
use App\Models\User;
use Database\Seeders\AdminSeeder;
use Database\Seeders\CustomerSeeder;
use Database\Seeders\StoreSeeder;
use Illuminate\Support\Facades\Hash;

use function Pest\Laravel\seed;

it('creates the admin account once and keeps a changed password', function () {
    seed(AdminSeeder::class);

    $admin = User::query()->where('email', 'admin@multitenant.localhost')->sole();
    expect(Hash::check('password', $admin->password))->toBeTrue();

    $admin->update(['password' => 'rotated-secret']);
    seed(AdminSeeder::class);

    expect(Hash::check('rotated-secret', $admin->refresh()->password))->toBeTrue()
        ->and(User::query()->count())->toBe(1);
});

it('keeps the primary store chosen in the admin when seeding again', function () {
    seed(StoreSeeder::class);

    Store::query()->where('slug', 'druk-3d')->update(['is_primary' => false]);
    Store::query()->where('slug', 'auto-gadzety')->update(['is_primary' => true]);

    seed(StoreSeeder::class);

    expect(Store::query()->where('is_primary', true)->pluck('slug')->all())->toBe(['auto-gadzety']);
});

it('creates the demo customer in the primary store', function () {
    seed([StoreSeeder::class, CustomerSeeder::class, CustomerSeeder::class]);

    $customer = Customer::query()->sole();

    expect($customer->email)->toBe('klient@multitenant.localhost')
        ->and(Hash::check('password', $customer->password))->toBeTrue()
        ->and($customer->registeredStore?->slug)->toBe('druk-3d');
});

it('gives every seeded store its theme preset', function () {
    seed(StoreSeeder::class);

    expect(Store::query()->orderBy('id')->get()->mapWithKeys(fn (Store $store): array => [$store->slug => $store->themePreset()])->all())->toBe([
        'druk-3d' => ThemePreset::Druk,
        'auto-gadzety' => ThemePreset::Auto,
        'zabawki' => ThemePreset::Zabawki,
    ]);
});
