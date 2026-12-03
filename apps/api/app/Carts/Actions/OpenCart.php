<?php

namespace App\Carts\Actions;

use App\Models\Cart;
use App\Models\Customer;
use App\Support\AdvisoryLock;
use Illuminate\Support\Facades\DB;

final readonly class OpenCart
{
    public function __invoke(?Customer $customer): Cart
    {
        if ($customer === null) {
            return $this->create(null);
        }

        return DB::transaction(function () use ($customer): Cart {
            AdvisoryLock::forTransaction("carts:customer:{$customer->id}");

            $existing = Cart::query()->open()->whereBelongsTo($customer)->latest()->first();

            return $existing ?? $this->create($customer);
        });
    }

    private function create(?Customer $customer): Cart
    {
        $cart = new Cart;
        $cart->customer()->associate($customer);
        $cart->extendLifetime();
        $cart->save();

        return $cart;
    }
}
