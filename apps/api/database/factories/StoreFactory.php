<?php

namespace Database\Factories;

use App\Enums\Currency;
use App\Models\Store;
use App\Models\StoreDomain;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Store> */
class StoreFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        $name = fake()->unique()->company();

        return [
            'slug' => Str::slug($name).'-'.Str::lower(Str::random(4)),
            'name' => $name,
            'is_primary' => false,
            'is_active' => true,
            'currency' => Currency::PLN,
            'locale' => 'pl',
            'order_number_prefix' => Str::upper(Str::random(6)),
            'theme' => [],
        ];
    }

    public function primary(): static
    {
        return $this->state(['is_primary' => true]);
    }

    public function inactive(): static
    {
        return $this->state(['is_active' => false]);
    }

    public function withDomain(string $host): static
    {
        return $this->has(StoreDomain::factory()->primary()->state(['host' => $host]), 'domains');
    }
}
