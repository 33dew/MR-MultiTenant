<?php

use App\Models\User;
use Database\Seeders\AdminSeeder;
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
