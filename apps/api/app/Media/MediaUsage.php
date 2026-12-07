<?php

namespace App\Media;

use App\Models\Media;
use App\Models\Product;
use App\Models\Scopes\StoreScope;
use App\Models\StorePage;
use App\Models\StoreSeoSettings;
use Illuminate\Database\Eloquent\Builder;

final readonly class MediaUsage
{
    private const int LIMIT = 5;

    /** @return list<string> */
    public function describe(Media $media): array
    {
        $products = Product::query()
            ->whereHas('images', fn (Builder $images) => $images->where('media_id', $media->id))
            ->orderBy('name')
            ->limit(self::LIMIT)
            ->pluck('name')
            ->map(fn (mixed $name): string => __('errors.media.used_by_product', ['name' => is_string($name) ? $name : '']));

        $pages = StorePage::query()
            ->withoutGlobalScope(StoreScope::class)
            ->with('store')
            ->whereHas('media', fn (Builder $usage) => $usage->whereKey($media->id)->where('store_page_media.in_published', true))
            ->orderBy('store_id')
            ->orderBy('slug')
            ->limit(self::LIMIT)
            ->get()
            ->map(fn (StorePage $page): string => __('errors.media.used_by_page', ['slug' => $page->slug, 'store' => $page->store->name ?? '']));

        $stores = $this->storeSettingsUsing($media)
            ->with('store')
            ->orderBy('store_id')
            ->limit(self::LIMIT)
            ->get()
            ->map(fn (StoreSeoSettings $settings): string => __('errors.media.used_by_store_seo', ['store' => $settings->store->name ?? '']));

        return [...$products->values()->all(), ...$pages->values()->all(), ...$stores->values()->all()];
    }

    public function isUsed(Media $media): bool
    {
        return Product::query()->whereHas('images', fn (Builder $images) => $images->where('media_id', $media->id))->exists()
            || $media->pages()->withoutGlobalScope(StoreScope::class)->wherePivot('in_published', true)->exists()
            || $this->storeSettingsUsing($media)->exists();
    }

    /** @return Builder<StoreSeoSettings> */
    private function storeSettingsUsing(Media $media): Builder
    {
        return StoreSeoSettings::query()
            ->withoutGlobalScope(StoreScope::class)
            ->where('og_image_media_id', $media->id);
    }
}
