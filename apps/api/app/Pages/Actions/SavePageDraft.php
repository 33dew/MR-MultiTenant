<?php

namespace App\Pages\Actions;

use App\Models\Store;
use App\Models\StorePage;
use App\Pages\PageChanged;
use App\Pages\PageData;
use App\Support\AdvisoryLock;
use Illuminate\Support\Facades\DB;

final readonly class SavePageDraft
{
    public static function lockKey(int $storeId, string $slug): string
    {
        return "store_pages:{$storeId}:{$slug}";
    }

    /** @throws PageChanged */
    public static function expect(?StorePage $page, int $expected): StorePage
    {
        if ($page === null || $page->version !== $expected) {
            throw PageChanged::sinceVersion($expected, $page === null ? 0 : $page->version);
        }

        return $page;
    }

    /** @param  int<0, max>  $expectedVersion */
    public function __invoke(Store $store, string $slug, string $title, PageData $data, int $expectedVersion): StorePage
    {
        return DB::transaction(function () use ($store, $slug, $title, $data, $expectedVersion): StorePage {
            AdvisoryLock::forTransaction(self::lockKey($store->id, $slug));

            $page = $store->pages()->withTrashed()->where('slug', $slug)->first();

            if ($expectedVersion === 0) {
                if ($page !== null && ! $page->trashed()) {
                    throw PageChanged::sinceVersion(0, $page->version);
                }

                $page ??= $store->pages()->make(['slug' => $slug]);
                $page->deleted_at = null;
                $page->withdraw();
            } else {
                $page = self::expect($page?->trashed() === true ? null : $page, $expectedVersion);
            }

            $page->fill(['title' => $title, 'draft' => $data]);
            $page->version = ($page->exists ? $page->version : 0) + 1;
            $page->save();

            return $page;
        });
    }
}
