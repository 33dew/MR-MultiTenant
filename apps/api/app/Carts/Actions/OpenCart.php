<?php

namespace App\Carts\Actions;

use App\Models\Cart;
use App\Models\Customer;
use App\Models\Store;
use App\Support\AdvisoryLock;
use Illuminate\Support\Facades\DB;

final readonly class OpenCart
{
    public function __invoke(Store $store, ?Customer $customer, ?string $idempotencyKey = null): Cart
    {
        if ($customer !== null) {
            return DB::transaction(function () use ($customer): Cart {
                AdvisoryLock::forTransaction("carts:customer:{$customer->id}");

                $existing = Cart::query()->open()->whereBelongsTo($customer)->latest()->first();

                return $existing ?? $this->create(null, $customer);
            });
        }

        if ($idempotencyKey === null) {
            return $this->create(null, null);
        }

        $digest = hash('sha256', $idempotencyKey);

        return DB::transaction(function () use ($store, $digest): Cart {
            Store::query()->whereKey($store->id)->sharedLock()->firstOrFail();
            AdvisoryLock::forTransaction("carts:idempotency:{$store->id}:{$digest}");

            $existing = Cart::query()
                ->where('idempotency_key', $digest)
                ->whereNull('checked_out_at')
                ->lockForUpdate()
                ->first();

            if ($existing !== null && $existing->expires_at->isFuture()) {
                return $existing;
            }

            if ($existing !== null) {
                $existing->idempotency_key = null;
                $existing->save();
            }

            return $this->create($digest, null);
        });
    }

    private function create(?string $idempotencyKey, ?Customer $customer): Cart
    {
        $cart = new Cart;
        $cart->idempotency_key = $idempotencyKey;
        $cart->customer()->associate($customer);
        $cart->extendLifetime();
        $cart->save();

        return $cart;
    }
}
