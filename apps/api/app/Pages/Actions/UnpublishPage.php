<?php

namespace App\Pages\Actions;

use App\Models\Store;
use App\Models\StorePage;
use App\Pages\PublishedPages;
use App\Support\AdvisoryLock;
use Illuminate\Support\Facades\DB;

final readonly class UnpublishPage
{
    public function __construct(private PublishedPages $publishedPages) {}

    public function __invoke(Store $store, string $slug): StorePage
    {
        return DB::transaction(function () use ($store, $slug): StorePage {
            AdvisoryLock::forTransaction(SavePageDraft::lockKey($store->id, $slug));

            $page = $store->pages()->where('slug', $slug)->firstOrFail();
            $page->withdraw();
            $page->save();
            $this->publishedPages->invalidate($store->id, $slug);

            return $page;
        });
    }
}
