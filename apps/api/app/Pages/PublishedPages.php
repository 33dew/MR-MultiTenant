<?php

namespace App\Pages;

use App\Models\Store;
use Illuminate\Contracts\Cache\Repository;
use Illuminate\Support\Facades\DB;

final readonly class PublishedPages
{
    private const string MISSING = 'missing';

    public function __construct(private Repository $cache) {}

    public function find(Store $store, string $slug): ?PublishedPage
    {
        $key = self::key($store->id, $slug, $this->generation($store->id, $slug));
        $cached = $this->cache->get($key);

        if ($cached === self::MISSING) {
            return null;
        }

        $page = is_array($cached) ? PublishedPage::fromCache($cached) : null;

        if ($page !== null) {
            return $page;
        }

        $model = $store->pages()->where('slug', $slug)->whereNotNull('published')->first();
        $page = $model === null ? null : PublishedPage::of($model);
        $this->cache->add($key, $page?->toCache() ?? self::MISSING, config()->integer('shop.pages.cache_ttl'));

        return $page;
    }

    public function invalidate(int $storeId, string $slug): void
    {
        DB::afterCommit(fn () => $this->cache->increment(self::generationKey($storeId, $slug)));
    }

    public static function key(int $storeId, string $slug, int $generation): string
    {
        return "store_pages:published:{$storeId}:{$slug}:{$generation}";
    }

    public static function generationKey(int $storeId, string $slug): string
    {
        return "store_pages:generation:{$storeId}:{$slug}";
    }

    private function generation(int $storeId, string $slug): int
    {
        $generation = $this->cache->get(self::generationKey($storeId, $slug));

        return is_numeric($generation) ? (int) $generation : 0;
    }
}
