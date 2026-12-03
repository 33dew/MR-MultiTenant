<?php

namespace App\Models\Scopes;

use App\Stores\CurrentStore;
use App\Stores\StoreNotResolvedException;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Scope;

/**
 * @implements Scope<Model>
 */
final class StoreScope implements Scope
{
    /**
     * @param  Builder<covariant Model>  $builder
     */
    public function apply(Builder $builder, Model $model): void
    {
        $currentStore = app(CurrentStore::class);

        if ($currentStore->isAcrossAllStores()) {
            return;
        }

        $builder->where($model->qualifyColumn('store_id'), $currentStore->id() ?? throw new StoreNotResolvedException);
    }
}
