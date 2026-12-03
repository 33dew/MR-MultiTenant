<?php

namespace Database\Seeders;

use App\Models\Customer;
use App\Models\Store;
use Illuminate\Database\Seeder;

class CustomerSeeder extends Seeder
{
    public function run(): void
    {
        $customer = Customer::query()->firstOrNew(['email' => 'klient@multitenant.localhost']);

        if ($customer->exists) {
            return;
        }

        $customer->forceFill([
            'password' => 'password',
            'first_name' => 'Jan',
            'last_name' => 'Kowalski',
            'phone' => '+48 600 100 200',
            'registered_store_id' => Store::query()->where('is_primary', true)->value('id'),
            'email_verified_at' => now(),
        ])->save();
    }
}
