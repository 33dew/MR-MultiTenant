<?php

namespace App\Orders\Actions;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Orders\InvalidOrderTransition;
use Illuminate\Support\Facades\DB;

final readonly class ChangeOrderStatus
{
    public function __invoke(Order $order, OrderStatus $status): Order
    {
        return DB::transaction(function () use ($order, $status): Order {
            $order = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();

            if (! $order->status->canTransitionTo($status)) {
                throw InvalidOrderTransition::between($order->status, $status);
            }

            $order->status = $status;

            if ($status === OrderStatus::Paid) {
                $order->paid_at = now();
            }

            $order->save();

            if ($status === OrderStatus::Cancelled) {
                $this->releaseStock($order);
            }

            return $order;
        });
    }

    private function releaseStock(Order $order): void
    {
        $items = $order->items()->where('stock_reserved', true)->whereNotNull('product_id')->get();

        if ($items->isEmpty()) {
            return;
        }

        $products = Product::withTrashed()
            ->whereKey($items->pluck('product_id')->all())
            ->orderBy('id')
            ->lockForUpdate()
            ->get()
            ->keyBy('id');

        $items->each(function (OrderItem $item) use ($products): void {
            $product = $products->get($item->product_id);

            if ($product !== null && $product->stock_quantity !== null) {
                $product->increment('stock_quantity', $item->quantity);
            }

            $item->update(['stock_reserved' => false]);
        });
    }
}
