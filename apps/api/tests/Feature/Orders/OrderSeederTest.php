<?php

use App\Enums\OrderStatus;
use App\Models\Order;
use Database\Seeders\DatabaseSeeder;

use function Pest\Laravel\seed;

it('seeds orders of the last 30 days across stores and statuses once', function () {
    seed(DatabaseSeeder::class);

    $orders = Order::query()->withoutGlobalScopes()->with('items')->get();

    expect($orders->count())->toBeGreaterThanOrEqual(30)
        ->and($orders->pluck('store_id')->unique()->count())->toBe(3)
        ->and($orders->pluck('status')->unique()->count())->toBeGreaterThanOrEqual(4)
        ->and($orders->every(fn (Order $order): bool => $order->placed_at->greaterThan(now()->subDays(31))))->toBeTrue()
        ->and($orders->every(fn (Order $order): bool => $order->items->isNotEmpty()))->toBeTrue()
        ->and($orders->every(fn (Order $order): bool => $order->total->amount === $order->subtotal->amount + $order->shipping_total->amount))->toBeTrue()
        ->and($orders->contains(fn (Order $order): bool => $order->status === OrderStatus::Completed))->toBeTrue();

    seed(DatabaseSeeder::class);

    expect(Order::query()->withoutGlobalScopes()->count())->toBe($orders->count());
});
