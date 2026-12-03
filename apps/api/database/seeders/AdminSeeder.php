<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::query()->firstOrNew(['email' => 'admin@multitenant.localhost']);

        if ($admin->exists) {
            return;
        }

        $admin->forceFill([
            'name' => 'Admin',
            'password' => 'password',
            'email_verified_at' => now(),
        ])->save();
    }
}
