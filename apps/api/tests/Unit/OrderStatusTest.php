<?php

use App\Enums\OrderStatus;

it('allows only the forward transitions of the fulfilment flow', function (OrderStatus $from, array $allowed) {
    foreach (OrderStatus::cases() as $to) {
        expect($from->canTransitionTo($to))->toBe(in_array($to, $allowed, true));
    }
})->with([
    'pending' => [OrderStatus::Pending, [OrderStatus::Paid, OrderStatus::Cancelled]],
    'paid' => [OrderStatus::Paid, [OrderStatus::Processing, OrderStatus::Cancelled]],
    'processing' => [OrderStatus::Processing, [OrderStatus::Shipped, OrderStatus::Cancelled]],
    'shipped' => [OrderStatus::Shipped, [OrderStatus::Completed]],
    'completed' => [OrderStatus::Completed, []],
    'cancelled' => [OrderStatus::Cancelled, []],
]);

it('counts paid and later orders as revenue', function () {
    expect(array_map(fn (OrderStatus $status): string => $status->value, array_filter(OrderStatus::cases(), fn (OrderStatus $status): bool => $status->countsAsRevenue())))
        ->toBe([1 => 'paid', 2 => 'processing', 3 => 'shipped', 4 => 'completed']);
});
