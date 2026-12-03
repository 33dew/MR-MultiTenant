<?php

namespace Database\Seeders;

use App\Enums\Currency;
use App\Models\Store;
use Illuminate\Database\Seeder;

class StoreSeeder extends Seeder
{
    public function run(): void
    {
        foreach ($this->stores() as $data) {
            $store = Store::query()->updateOrCreate(['slug' => $data['slug']], [
                'name' => $data['name'],
                'is_primary' => $data['is_primary'],
                'is_active' => true,
                'currency' => Currency::PLN,
                'locale' => 'pl',
                'order_number_prefix' => $data['order_number_prefix'],
                'theme' => $data['theme'],
            ]);

            $store->domains()->updateOrCreate(['host' => $data['host']], ['is_primary' => true]);
        }
    }

    /**
     * @return list<array{slug: string, name: string, host: string, is_primary: bool, order_number_prefix: string, theme: array<string, string>}>
     */
    private function stores(): array
    {
        return [
            [
                'slug' => 'druk-3d',
                'name' => 'Druk 3D',
                'host' => 'multitenant.localhost',
                'is_primary' => true,
                'order_number_prefix' => 'DRUK',
                'theme' => ['accent' => '#ff6b2c'],
            ],
            [
                'slug' => 'auto-gadzety',
                'name' => 'Auto gadżety',
                'host' => 'auto.multitenant.localhost',
                'is_primary' => false,
                'order_number_prefix' => 'AUTO',
                'theme' => ['accent' => '#1f6feb'],
            ],
            [
                'slug' => 'zabawki',
                'name' => 'Zabawki',
                'host' => 'zabawki.multitenant.localhost',
                'is_primary' => false,
                'order_number_prefix' => 'ZAB',
                'theme' => ['accent' => '#e5484d'],
            ],
        ];
    }
}
