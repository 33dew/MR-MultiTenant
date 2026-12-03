<?php

namespace App\Stores\Actions;

use App\Models\Order;
use App\Models\Scopes\StoreScope;
use App\Models\Store;
use App\Stores\PrimaryStoreRequired;
use App\Stores\StoreHasOrders;
use App\Support\AdvisoryLock;
use Illuminate\Support\Facades\DB;

final readonly class DeleteStore
{
    public function __invoke(Store $store): void
    {
        DB::transaction(function () use ($store): void {
            AdvisoryLock::forTransaction(SaveStore::LOCK);

            Store::query()->whereKey($store->id)->lockForUpdate()->sole();
            $store->refresh();

            if ($store->is_primary) {
                throw PrimaryStoreRequired::cannotDelete();
            }

            if (Order::query()->withoutGlobalScope(StoreScope::class)->where('store_id', $store->id)->exists()) {
                throw StoreHasOrders::cannotDelete();
            }

            $store->delete();
        });
    }
}
