<?php

namespace App\Stores;

use App\Models\Store;
use Closure;

final class CurrentStore
{
    private ?Store $store = null;

    private bool $acrossAllStores = false;

    public function set(Store $store): void
    {
        $this->store = $store;
        $this->acrossAllStores = false;
    }

    public function allowAllStores(): void
    {
        $this->store = null;
        $this->acrossAllStores = true;
    }

    public function clear(): void
    {
        $this->store = null;
        $this->acrossAllStores = false;
    }

    public function get(): ?Store
    {
        return $this->store;
    }

    public function id(): ?int
    {
        return $this->store?->id;
    }

    public function has(): bool
    {
        return $this->store !== null;
    }

    public function isAcrossAllStores(): bool
    {
        return $this->acrossAllStores;
    }

    public function require(): Store
    {
        return $this->store ?? throw new StoreNotResolvedException;
    }

    /**
     * @template TReturn
     *
     * @param  Closure(): TReturn  $callback
     * @return TReturn
     */
    public function runAs(Store $store, Closure $callback): mixed
    {
        return $this->runWith($store, false, $callback);
    }

    /**
     * @template TReturn
     *
     * @param  Closure(): TReturn  $callback
     * @return TReturn
     */
    public function runAcrossAllStores(Closure $callback): mixed
    {
        return $this->runWith(null, true, $callback);
    }

    /**
     * @template TReturn
     *
     * @param  Closure(): TReturn  $callback
     * @return TReturn
     */
    private function runWith(?Store $store, bool $acrossAllStores, Closure $callback): mixed
    {
        [$previousStore, $previousAcrossAllStores] = [$this->store, $this->acrossAllStores];
        [$this->store, $this->acrossAllStores] = [$store, $acrossAllStores];

        try {
            return $callback();
        } finally {
            [$this->store, $this->acrossAllStores] = [$previousStore, $previousAcrossAllStores];
        }
    }
}
