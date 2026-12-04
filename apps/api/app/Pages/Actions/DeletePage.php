<?php

namespace App\Pages\Actions;

use App\Models\Store;
use App\Pages\PublishedPages;
use App\Support\AdvisoryLock;
use Illuminate\Support\Facades\DB;

final readonly class DeletePage
{
    public function __construct(private PublishedPages $publishedPages) {}

    public function __invoke(Store $store, string $slug): void
    {
        DB::transaction(function () use ($store, $slug): void {
            AdvisoryLock::forTransaction(SavePageDraft::lockKey($store->id, $slug));

            $page = $store->pages()->where('slug', $slug)->firstOrFail();
            $page->withdraw();
            $page->save();
            $page->delete();
            $this->publishedPages->invalidate($store->id, $slug);
        });
    }
}
