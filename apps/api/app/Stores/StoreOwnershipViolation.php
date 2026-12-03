<?php

namespace App\Stores;

use Illuminate\Database\Eloquent\Model;
use LogicException;

final class StoreOwnershipViolation extends LogicException
{
    public static function foreignStore(Model $model, int $storeId, int $currentStoreId): self
    {
        return new self(sprintf(
            'Cannot write %s owned by store %d while store %d is the current store.',
            $model::class,
            $storeId,
            $currentStoreId,
        ));
    }

    public static function reassignment(Model $model): self
    {
        return new self(sprintf('Cannot move %s to another store.', $model::class));
    }
}
