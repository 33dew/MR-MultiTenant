<?php

namespace App\Stores\Actions;

use App\Models\Store;
use App\Stores\PrimaryStoreRequired;
use App\Support\AdvisoryLock;
use Illuminate\Support\Facades\DB;

final readonly class SaveStore
{
    public const string LOCK = 'stores';

    /**
     * @param  array<string, mixed>  $attributes
     * @param  list<array{host: string, is_primary: bool}>|null  $domains
     */
    public function __invoke(Store $store, array $attributes, ?array $domains = null): Store
    {
        return DB::transaction(function () use ($store, $attributes, $domains): Store {
            AdvisoryLock::forTransaction(self::LOCK);

            if ($store->exists) {
                $store->refresh();
            }

            $currentPrimary = Store::query()->where('is_primary', true)->first();

            $store->fill($attributes);

            $this->guardPrimary($store, $currentPrimary);

            if ($store->is_primary && $currentPrimary !== null && ! $currentPrimary->is($store)) {
                $currentPrimary->update(['is_primary' => false]);
            }

            $store->save();

            if ($domains !== null) {
                $this->syncDomains($store, $domains);
            }

            return $store->load('domains');
        });
    }

    private function guardPrimary(Store $store, ?Store $currentPrimary): void
    {
        if ($currentPrimary === null) {
            $store->is_primary = true;
        }

        if ($currentPrimary !== null && $currentPrimary->is($store) && ! $store->is_primary) {
            throw PrimaryStoreRequired::cannotDemote();
        }

        if ($store->is_primary && ! $store->is_active) {
            throw PrimaryStoreRequired::mustBeActive();
        }
    }

    /** @param  list<array{host: string, is_primary: bool}>  $domains */
    private function syncDomains(Store $store, array $domains): void
    {
        $store->domains()->whereNotIn('host', array_column($domains, 'host'))->delete();
        $store->domains()->update(['is_primary' => false]);

        foreach ($domains as $domain) {
            $store->domains()->updateOrCreate(['host' => $domain['host']], ['is_primary' => $domain['is_primary']]);
        }
    }
}
