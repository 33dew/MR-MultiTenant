<?php

namespace App\Pages\Actions;

use App\Models\Store;
use App\Models\StorePage;
use App\Pages\PublishedPages;
use App\Support\AdvisoryLock;
use Illuminate\Support\Facades\DB;

final readonly class PublishPage
{
    public function __construct(private PublishedPages $publishedPages) {}

    public function __invoke(Store $store, string $slug, int $expectedVersion): StorePage
    {
        return DB::transaction(function () use ($store, $slug, $expectedVersion): StorePage {
            AdvisoryLock::forTransaction(SavePageDraft::lockKey($store->id, $slug));

            $page = SavePageDraft::expect($store->pages()->where('slug', $slug)->first(), $expectedVersion);
            $page->publishDraft();
            $page->save();
            $this->publishedPages->invalidate($store->id, $slug);

            return $page;
        });
    }
}
