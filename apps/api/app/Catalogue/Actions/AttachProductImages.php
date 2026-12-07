<?php

namespace App\Catalogue\Actions;

use App\Models\Media;
use App\Models\Product;
use App\Models\ProductImage;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final readonly class AttachProductImages
{
    /**
     * @param  list<int>  $mediaIds
     * @return Collection<int, ProductImage>
     */
    public function __invoke(Product $product, array $mediaIds): Collection
    {
        return DB::transaction(function () use ($product, $mediaIds): Collection {
            Product::query()->whereKey($product->id)->lockForUpdate()->sole();

            $available = Media::query()->whereKey($mediaIds)->sharedLock()->get(['id', 'status']);

            if ($available->count() !== count($mediaIds)) {
                throw ValidationException::withMessages(['media_ids' => __('validation.exists', ['attribute' => 'media_ids'])]);
            }

            if ($available->contains(fn (Media $media): bool => ! $media->isReady())) {
                throw ValidationException::withMessages(['media_ids' => __('errors.media.not_ready')]);
            }

            $attached = ProductImage::query()->where('product_id', $product->id)->pluck('media_id')->all();
            $position = ProductImage::query()->where('product_id', $product->id)->max('position');
            $position = is_numeric($position) ? (int) $position + 1 : 0;
            $created = new Collection;

            foreach ($mediaIds as $mediaId) {
                if (! in_array($mediaId, $attached, false)) {
                    $created->push($product->images()->create(['media_id' => $mediaId, 'position' => $position++]));
                }
            }

            return $created;
        });
    }
}
