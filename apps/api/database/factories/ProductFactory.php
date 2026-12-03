<?php

namespace Database\Factories;

use App\Enums\Currency;
use App\Enums\ProductStatus;
use App\Models\Product;
use App\Models\Store;
use App\Support\Money\Money;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Product> */
class ProductFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        $name = Str::ucfirst(rtrim(fake()->unique()->sentence(3), '.'));

        return [
            'name' => $name,
            'slug' => Str::slug($name).'-'.Str::lower(Str::random(5)),
            'sku' => Str::upper(Str::random(10)),
            'description' => fake()->paragraph(),
            'status' => ProductStatus::Active,
            'price' => Money::of(fake()->numberBetween(990, 49900), Currency::PLN),
            'stock_quantity' => fake()->optional(0.7)->numberBetween(0, 50),
        ];
    }

    public function draft(): static
    {
        return $this->state(['status' => ProductStatus::Draft]);
    }

    public function archived(): static
    {
        return $this->state(['status' => ProductStatus::Archived]);
    }

    public function priced(int $amount): static
    {
        return $this->state(['price' => Money::of($amount, Currency::PLN)]);
    }

    public function inStore(Store $store, bool $visible = true, int $position = 0): static
    {
        return $this->hasAttached($store, ['is_visible' => $visible, 'position' => $position], 'stores');
    }
}
