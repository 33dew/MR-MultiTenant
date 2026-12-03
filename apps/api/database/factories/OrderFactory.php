<?php

namespace Database\Factories;

use App\Enums\Currency;
use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\Store;
use App\Support\Money\Money;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Order> */
class OrderFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        $subtotal = fake()->numberBetween(1000, 50000);

        return [
            'number' => 'TEST-'.now()->year.'-'.Str::upper(Str::random(10)),
            'store_id' => Store::factory(),
            'customer_id' => null,
            'email' => fake()->safeEmail(),
            'status' => OrderStatus::Pending,
            'subtotal' => Money::of($subtotal, Currency::PLN),
            'shipping_total' => Money::of(1499, Currency::PLN),
            'total' => Money::of($subtotal + 1499, Currency::PLN),
            'shipping_address' => [
                'full_name' => fake()->name(),
                'street' => fake()->streetAddress(),
                'city' => fake()->city(),
                'postal_code' => fake()->numerify('##-###'),
                'country_code' => 'PL',
                'phone' => null,
            ],
            'placed_at' => now(),
        ];
    }

    public function forStore(Store $store): static
    {
        return $this->state(['store_id' => $store->id]);
    }

    public function status(OrderStatus $status): static
    {
        return $this->state(['status' => $status]);
    }
}
