<?php

namespace App\Catalogue;

use App\Enums\ProductAvailability;
use App\Enums\ProductSort;
use App\Models\Collections\CategoryCollection;
use App\Models\Product;
use App\Models\Store;
use App\Support\Money\Money;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\DB;

final readonly class StorefrontCatalogue
{
    private const string CATEGORY_ANCESTORS = <<<'SQL'
        (
            WITH RECURSIVE ancestors (category_id, ancestor_id, parent_id) AS (
                SELECT id, id, parent_id FROM categories WHERE store_id = ?
                UNION ALL
                SELECT ancestors.category_id, parents.id, parents.parent_id
                FROM ancestors
                JOIN categories AS parents ON parents.id = ancestors.parent_id
            )
            SELECT category_id, ancestor_id FROM ancestors
        ) AS ancestors
        SQL;

    public function categoryTree(Store $store): CategoryCollection
    {
        return $this->categories($store)->toTree();
    }

    public function listing(Store $store, ProductFilters $filters): ProductListing
    {
        $categories = $this->categories($store);
        $categoryIds = $this->categorySubtreeIds($categories, $filters->category);

        $query = $this->filtered($store, $filters, $categoryIds)
            ->with(['images' => fn (HasMany $images) => $images->limit(1)]);

        $this->sort($query, $filters->sort);

        return new ProductListing(
            $query->paginate($filters->perPage)->withQueryString(),
            $this->facets($store, $filters, $categories, $categoryIds),
        );
    }

    public function product(Store $store, string $slug): Product
    {
        return Product::query()
            ->visibleIn($store)
            ->where('products.slug', $slug)
            ->with(['images', 'categories' => fn (BelongsToMany $categories) => $categories->ordered()])
            ->firstOrFail();
    }

    /**
     * @param  list<int>|null  $categoryIds
     * @return Builder<Product>
     */
    private function filtered(Store $store, ProductFilters $filters, ?array $categoryIds, ?Facet $except = null): Builder
    {
        $query = Product::query()->visibleIn($store);

        if ($categoryIds !== null && $except !== Facet::Category) {
            $query->inCategories($categoryIds);
        }

        if ($filters->slugs !== []) {
            $query->whereIn('products.slug', $filters->slugs);
        }

        if ($filters->search !== null) {
            $query->search($filters->search);
        }

        if ($except !== Facet::Price) {
            $query->pricedBetween($filters->priceMin, $filters->priceMax);
        }

        if ($filters->availability !== [] && $except !== Facet::Availability) {
            $query->withAvailability($filters->availability);
        }

        return $query;
    }

    /** @param  list<int>|null  $categoryIds */
    private function facets(Store $store, ProductFilters $filters, CategoryCollection $categories, ?array $categoryIds): ProductFacets
    {
        $availability = $this->filtered($store, $filters, $categoryIds, Facet::Availability)
            ->toBase()
            ->reorder()
            ->select(DB::raw(ProductAvailability::sqlExpression('products.stock_quantity').' AS availability'), DB::raw('count(*) AS products'))
            ->groupBy('availability')
            ->pluck('products', 'availability');

        $prices = $this->filtered($store, $filters, $categoryIds, Facet::Price)
            ->toBase()
            ->reorder()
            ->select(DB::raw('min(products.price) AS min_price'), DB::raw('max(products.price) AS max_price'))
            ->first();

        $count = fn (ProductAvailability $state): int => is_numeric($value = $availability->get($state->value)) ? (int) $value : 0;
        $money = fn (mixed $amount): ?Money => is_numeric($amount) ? Money::of((int) $amount, $store->currency) : null;

        return new ProductFacets(
            inStock: $count(ProductAvailability::InStock),
            madeToOrder: $count(ProductAvailability::MadeToOrder),
            outOfStock: $count(ProductAvailability::OutOfStock),
            priceMin: $money(data_get($prices, 'min_price')),
            priceMax: $money(data_get($prices, 'max_price')),
            categories: $this->categoryCounts($store, $filters, $categories),
        );
    }

    /** @return list<CategoryCount> */
    private function categoryCounts(Store $store, ProductFilters $filters, CategoryCollection $categories): array
    {
        $products = $this->filtered($store, $filters, null, Facet::Category)->toBase()->reorder()->select('products.id');

        $counts = DB::query()
            ->fromRaw(self::CATEGORY_ANCESTORS, [$store->id])
            ->join('category_product', 'category_product.category_id', '=', 'ancestors.category_id')
            ->whereIn('category_product.product_id', $products)
            ->groupBy('ancestors.ancestor_id')
            ->selectRaw('ancestors.ancestor_id, count(DISTINCT category_product.product_id) AS products')
            ->pluck('products', 'ancestor_id');

        $result = [];

        foreach ($categories as $category) {
            $value = $counts->get($category->id);
            $result[] = new CategoryCount($category->slug, is_numeric($value) ? (int) $value : 0);
        }

        return $result;
    }

    /** @return list<int>|null */
    private function categorySubtreeIds(CategoryCollection $categories, ?string $slug): ?array
    {
        if ($slug === null) {
            return null;
        }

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
