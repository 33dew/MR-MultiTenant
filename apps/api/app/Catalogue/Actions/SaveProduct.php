<?php

namespace App\Catalogue\Actions;

use App\Models\Category;
use App\Models\Product;
use App\Models\ProductSlugRedirect;
use App\Models\Scopes\StoreScope;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final readonly class SaveProduct
{
    /**
     * @param  array<string, mixed>  $attributes
     * @param  array<int, array{is_visible: bool, position: int}>|null  $stores
     * @param  list<int>|null  $categoryIds
     */
    public function __invoke(Product $product, array $attributes, ?array $stores = null, ?array $categoryIds = null): Product
    {
        return DB::transaction(function () use ($product, $attributes, $stores, $categoryIds): Product {
            if ($product->exists) {
                Product::query()->whereKey($product->id)->lockForUpdate()->sole();
                $product->refresh();
            }

            $previousSlug = $product->exists ? $product->slug : null;
            $product->fill($attributes)->save();

            if ($product->slug !== $previousSlug) {
                $this->rememberSlug($product, $previousSlug);
            }

            if ($stores !== null) {
                $product->stores()->sync($stores);
            }

            $storeIds = $this->assignedStoreIds($product);

            if ($categoryIds !== null) {
                $this->guardCategoriesBelongTo($categoryIds, $storeIds);
                $product->categories()->sync($categoryIds);
            } elseif ($stores !== null) {
                $this->detachCategoriesOutside($product, $storeIds);
            }

            return $product;
        });
    }

    private function rememberSlug(Product $product, ?string $previousSlug): void
    {
        $product->slugRedirects()->where('slug', $product->slug)->delete();

        if ($previousSlug !== null) {
            ProductSlugRedirect::query()->updateOrCreate(['slug' => $previousSlug], ['product_id' => $product->id]);
        }
    }

    /** @return list<int> */
    private function assignedStoreIds(Product $product): array
    {
        return array_values(array_map(fn (mixed $id): int => is_numeric($id) ? (int) $id : 0, $product->stores()->pluck('stores.id')->all()));
    }

    /**
     * @param  list<int>  $categoryIds
     * @param  list<int>  $storeIds
     */
    private function guardCategoriesBelongTo(array $categoryIds, array $storeIds): void
    {
        $foreign = Category::query()
            ->withoutGlobalScope(StoreScope::class)
            ->whereKey($categoryIds)
            ->whereNotIn('store_id', $storeIds)
            ->exists();

        if ($foreign) {
            throw ValidationException::withMessages([
                'category_ids' => __('errors.category.foreign_store'),
            ]);
        }
    }

    /** @param  list<int>  $storeIds */
    private function detachCategoriesOutside(Product $product, array $storeIds): void
    {
        $orphaned = $product->categories()
            ->withoutGlobalScope(StoreScope::class)
            ->whereNotIn('categories.store_id', $storeIds)
            ->pluck('categories.id');

        if ($orphaned->isNotEmpty()) {
            $product->categories()->detach($orphaned->all());
        }
    }
}
