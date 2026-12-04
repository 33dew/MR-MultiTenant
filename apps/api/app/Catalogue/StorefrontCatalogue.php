<?php

namespace App\Catalogue;

use App\Enums\ProductSort;
use App\Models\Collections\CategoryCollection;
use App\Models\Product;
use App\Models\Store;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

final readonly class StorefrontCatalogue
{
    public function categoryTree(Store $store): CategoryCollection
    {
        return $this->categories($store)->toTree();
    }

    /** @return LengthAwarePaginator<int, Product> */
    public function products(Store $store, ProductFilters $filters): LengthAwarePaginator
    {
        $query = Product::query()
            ->visibleIn($store)
            ->with(['images' => fn (HasMany $images) => $images->limit(1)]);

        if ($filters->category !== null) {
            $query->inCategories($this->categorySubtreeIds($store, $filters->category));
        }

        if ($filters->slugs !== []) {
            $query->whereIn('products.slug', $filters->slugs);
        }

        if ($filters->search !== null) {
            $query->search($filters->search);
        }

        $this->sort($query, $filters->sort);

        return $query->paginate($filters->perPage)->withQueryString();
    }

    public function product(Store $store, string $slug): Product
    {
        return Product::query()
            ->visibleIn($store)
            ->where('products.slug', $slug)
            ->with(['images', 'categories' => fn (BelongsToMany $categories) => $categories->ordered()])
            ->firstOrFail();
    }

    /** @return list<int> */
    private function categorySubtreeIds(Store $store, string $slug): array
    {
        $categories = $this->categories($store);
        $root = $categories->findBySlug($slug);

        return $root === null ? [] : $categories->subtreeIdsOf($root);
    }

    private function categories(Store $store): CategoryCollection
    {
        return CategoryCollection::make($store->categories()->ordered()->get()->all());
    }

    /** @param  Builder<Product>  $query */
    private function sort(Builder $query, ProductSort $sort): void
    {
        match ($sort) {
            ProductSort::Position => $query->orderBy('product_store.position'),
            ProductSort::Newest => $query->latest('products.created_at'),
            ProductSort::PriceAscending => $query->orderBy('products.price'),
            ProductSort::PriceDescending => $query->orderByDesc('products.price'),
            ProductSort::Name => $query->orderBy('products.name'),
        };

        $query->orderBy('products.id');
    }
}
