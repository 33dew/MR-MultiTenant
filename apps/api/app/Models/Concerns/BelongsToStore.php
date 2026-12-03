<?php

namespace App\Models\Concerns;

use App\Models\Scopes\StoreScope;
use App\Models\Store;
use App\Stores\CurrentStore;
use App\Stores\StoreOwnershipViolation;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @phpstan-require-extends Model
 */
trait BelongsToStore
{
    public static function bootBelongsToStore(): void
    {
        static::addGlobalScope(new StoreScope);

        static::creating(function (Model $model): void {
            $currentStoreId = app(CurrentStore::class)->id();

            if ($currentStoreId === null) {
                return;
            }

            $model->setAttribute('store_id', $model->getAttribute('store_id') ?? $currentStoreId);
            self::assertOwnedBy($model, self::storeIdOf($model), $currentStoreId);
        });

        static::updating(function (Model $model): void {
            if ($model->isDirty('store_id')) {
                throw StoreOwnershipViolation::reassignment($model);
            }

            self::assertOwnedByCurrentStore($model);
        });

        static::deleting(function (Model $model): void {
            self::assertOwnedByCurrentStore($model);
        });
    }

    /** @return BelongsTo<Store, $this> */
    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    private static function assertOwnedByCurrentStore(Model $model): void
    {
        $currentStoreId = app(CurrentStore::class)->id();

        if ($currentStoreId !== null) {
            self::assertOwnedBy($model, self::storeIdOf($model, original: true), $currentStoreId);
        }
    }

    private static function assertOwnedBy(Model $model, int $storeId, int $currentStoreId): void
    {
        if ($storeId !== $currentStoreId) {
            throw StoreOwnershipViolation::foreignStore($model, $storeId, $currentStoreId);
        }
    }

    private static function storeIdOf(Model $model, bool $original = false): int
    {
        $storeId = $original ? $model->getOriginal('store_id') : $model->getAttribute('store_id');

        return is_numeric($storeId) ? (int) $storeId : 0;
    }
}
