<?php

namespace Database\Seeders;

use App\Enums\Currency;
use App\Enums\ThemePreset;
use App\Models\Store;
use Illuminate\Database\Seeder;

class StoreSeeder extends Seeder
{
    public function run(): void
    {
        foreach ($this->stores() as $data) {
            $store = Store::query()->updateOrCreate(['slug' => $data['slug']], [
                'name' => $data['name'],
                'is_active' => true,
                'currency' => Currency::PLN,
                'locale' => 'pl',
                'order_number_prefix' => $data['order_number_prefix'],
                'theme' => $data['theme'],
            ]);

            $store->domains()->updateOrCreate(['host' => $data['host']], ['is_primary' => true]);
        }

        if (! Store::query()->where('is_primary', true)->exists()) {
            Store::query()->where('slug', 'druk-3d')->update(['is_primary' => true]);
        }
    }

    /**
     * @return list<array{slug: string, name: string, host: string, order_number_prefix: string, theme: array<string, string>}>
     */
    private function stores(): array
    {
        return [
            [
                'slug' => 'druk-3d',
                'name' => 'Druk 3D',
                'host' => 'multitenant.localhost',
                'order_number_prefix' => 'DRUK',
                'theme' => ['accent' => '#c2410c', 'accent_dark' => '#ff7a33', 'preset' => ThemePreset::Druk->value],
            ],
            [
                'slug' => 'auto-gadzety',
                'name' => 'Auto gadżety',
                'host' => 'auto.multitenant.localhost',
                'order_number_prefix' => 'AUTO',
                'theme' => ['accent' => '#0f5fa8', 'preset' => ThemePreset::Auto->value],
            ],
            [
                'slug' => 'zabawki',
                'name' => 'Zabawki',
                'host' => 'zabawki.multitenant.localhost',
                'order_number_prefix' => 'ZAB',
                'theme' => ['accent' => '#ffc21a', 'preset' => ThemePreset::Zabawki->value],
            ],
        ];
    }
}
