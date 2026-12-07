<?php

namespace App\Pages\Actions;

use App\Enums\MediaStatus;
use App\Models\Media;
use App\Models\Store;
use App\Models\StorePage;
use App\Pages\PublishedPages;
use App\Support\AdvisoryLock;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final readonly class PublishPage
{
    public function __construct(private PublishedPages $publishedPages) {}

    public function __invoke(Store $store, string $slug, int $expectedVersion): StorePage
    {
        return DB::transaction(function () use ($store, $slug, $expectedVersion): StorePage {
            AdvisoryLock::forTransaction(SavePageDraft::lockKey($store->id, $slug));

            $page = SavePageDraft::expect($store->pages()->where('slug', $slug)->first(), $expectedVersion);
            $this->ensureMediaReady($page);
            $page->publishDraft();
            $page->save();
            $this->publishedPages->invalidate($store->id, $slug);

            return $page;
        });
    }

    /** @throws ValidationException */
    private function ensureMediaReady(StorePage $page): void
    {
        $ids = $page->draft->mediaIds();

        if ($ids !== [] && Media::query()->whereKey($ids)->where('status', '!=', MediaStatus::Ready)->sharedLock()->exists()) {
            throw ValidationException::withMessages(['data' => __('errors.media.not_ready')]);
        }
    }
}
