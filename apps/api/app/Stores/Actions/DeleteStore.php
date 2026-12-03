<?php

namespace App\Stores\Actions;

use App\Models\Store;
use App\Stores\PrimaryStoreRequired;
use App\Support\AdvisoryLock;
use Illuminate\Support\Facades\DB;

final readonly class DeleteStore
{
    public function __invoke(Store $store): void
    {
        DB::transaction(function () use ($store): void {
            AdvisoryLock::forTransaction(SaveStore::LOCK);

            $store->refresh();

            if ($store->is_primary) {
                throw PrimaryStoreRequired::cannotDelete();
            }

            $store->delete();
        });
    }
}
