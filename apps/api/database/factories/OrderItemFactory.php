<?php

namespace Database\Factories;

use App\Enums\Currency;
use App\Models\Order;
use App\Models\OrderItem;
use App\Support\Money\Money;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<OrderItem> */
class OrderItemFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        $price = fake()->numberBetween(990, 20000);

        return [
            'order_id' => Order::factory(),
            'product_id' => null,
            'name' => fake()->words(3, true),
            'sku' => Str::upper(Str::random(10)),
            'unit_price' => Money::of($price, Currency::PLN),
            'quantity' => 1,
            'total' => Money::of($price, Currency::PLN),
            'stock_reserved' => false,
        ];
    }
}
