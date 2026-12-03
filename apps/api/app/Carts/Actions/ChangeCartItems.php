<?php

namespace App\Carts\Actions;

use App\Carts\CartClosed;
use App\Carts\CartPricing;
use App\Carts\LineProblem;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Product;
use App\Models\Store;
use App\Support\Validation\ValidationMessage;
use Closure;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final readonly class ChangeCartItems
{
    public function add(Cart $cart, Store $store, int $productId, int $quantity): Cart
    {
        return $this->locked($cart, function (Cart $cart) use ($store, $productId, $quantity): void {
            $item = $cart->items()->firstOrNew(['product_id' => $productId]);
            $item->quantity = $this->acceptedQuantity($store, $productId, ($item->exists ? $item->quantity : 0) + $quantity);
            $item->save();
        });
    }

    public function update(Cart $cart, Store $store, int $productId, int $quantity): Cart
    {
        return $this->locked($cart, function (Cart $cart) use ($store, $productId, $quantity): void {
            $item = $this->item($cart, $productId);
            $item->quantity = $this->acceptedQuantity($store, $productId, $quantity);
            $item->save();
        });
    }

    public function remove(Cart $cart, int $productId): Cart
    {
        return $this->locked($cart, function (Cart $cart) use ($productId): void {
            $this->item($cart, $productId)->delete();
        });
    }

    /** @param  Closure(Cart): void  $change */
    private function locked(Cart $cart, Closure $change): Cart
    {
        return DB::transaction(function () use ($cart, $change): Cart {
            $cart = Cart::query()->whereKey($cart->getKey())->lockForUpdate()->firstOrFail();

            if ($cart->checked_out_at !== null) {
                throw CartClosed::alreadyCheckedOut();
            }

            if ($cart->expires_at->isPast()) {
                throw (new ModelNotFoundException)->setModel(Cart::class, [$cart->id]);
            }

            $change($cart);

            $cart->version++;
            $cart->extendLifetime();
            $cart->save();

            return $cart;
        });
    }

    private function item(Cart $cart, int $productId): CartItem
    {
        return $cart->items()->where('product_id', $productId)->first()
            ?? throw (new ModelNotFoundException)->setModel(CartItem::class, [$productId]);
    }

    /** @return positive-int */
    private function acceptedQuantity(Store $store, int $productId, int $quantity): int
    {
        $product = Product::query()->visibleIn($store)->where('products.id', $productId)->first();
        $max = config()->integer('shop.cart.max_quantity');

        if ($quantity < 1) {
            throw ValidationException::withMessages([
                'quantity' => ValidationMessage::for('min.numeric', 'quantity', ['min' => 1]),
            ]);
        }

        if ($quantity > $max) {
            throw ValidationException::withMessages([
                'quantity' => ValidationMessage::for('max.numeric', 'quantity', ['max' => $max]),
            ]);
        }

        $problem = $product === null ? null : CartPricing::problemFor($store, $product, $quantity, true);

        match (true) {
            $product === null, $problem === LineProblem::Unavailable => throw ValidationException::withMessages([
                'product_id' => __('errors.cart.product_unavailable'),
            ]),
            $problem === LineProblem::InsufficientStock && $product->stock_quantity === 0 => throw ValidationException::withMessages([
                'product_id' => __('errors.cart.product_out_of_stock'),
            ]),
            $problem === LineProblem::InsufficientStock => throw ValidationException::withMessages([
                'quantity' => ValidationMessage::for('max.numeric', 'quantity', ['max' => (int) $product->stock_quantity]),
            ]),
            default => null,
        };

        return $quantity;
    }
}
