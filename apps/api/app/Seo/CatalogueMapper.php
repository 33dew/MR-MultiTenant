<?php

namespace App\Seo;

use App\Models\Category;
use App\Models\Product;
use App\Models\Store;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Cache\Repository;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

final readonly class CatalogueMapper
{
    public const int SUMMARY_LENGTH = 200;

    private const string VERSION_KEY = 'catalogue_map:version';

    private const array PRODUCT_COLUMNS = [
        'products.id',
        'products.slug',
        'products.name',
        'products.description',
        'products.price',
        'products.currency',
        'products.stock_quantity',
        'products.lead_time_days',
        'products.updated_at',
    ];

    public function __construct(private Repository $cache) {}

    public function for(Store $store): CatalogueMap
    {
        $key = $this->key($store, 'summary');
        $cached = $this->cache->get($key);
        $map = is_array($cached) ? CatalogueMap::fromCache($cached) : null;

        if ($map !== null) {
            return $map;
        }

        $map = $this->build($store);
        $this->cache->put($key, $map->toCache(), $this->ttl());

        return $map;
    }

    /** @return list<MappedProduct> */
    public function products(Store $store, CatalogueMap $map, int $page): array
    {
        $key = $this->key($store, "products:{$map->pageSize}:{$page}");
        $cached = $this->cache->get($key);
        $products = is_array($cached) ? self::productsFromCache($cached) : null;

        if ($products !== null) {
            return $products;
        }

        $products = [];

        foreach ($this->visibleProducts($store)->orderBy('product_store.position')->orderBy('products.id')->forPage($page, $map->pageSize)->cursor() as $product) {
            $products[] = new MappedProduct(
                $product->slug,
                $product->name,
                self::summary($product->description),
                $product->price,
                $product->availability(),
                $product->lead_time_days,
                ($product->updated_at ?? now())->toImmutable(),
            );
        }

        $this->cache->put($key, array_map(fn (MappedProduct $product): array => $product->toCache(), $products), $this->ttl());

        return $products;
    }

    public function invalidate(): void
    {
        if ($this->cache->increment(self::VERSION_KEY) === false) {
            $this->cache->forever(self::VERSION_KEY, 1);
        }
    }

    public function invalidateAfterCommit(): void
    {
        DB::afterCommit(fn () => $this->invalidate());
    }

    private function build(Store $store): CatalogueMap
    {
        $categories = $store->categories()->ordered()->get(['id', 'store_id', 'parent_id', 'slug', 'name', 'description', 'updated_at']);
        $slugs = $categories->mapWithKeys(fn (Category $category): array => [$category->id => $category->slug]);
        $products = Product::query()->visibleIn($store)->toBase()->reorder()->select(DB::raw('count(*) AS total'), DB::raw('count(*) FILTER (WHERE products.stock_quantity IS NULL) AS made_to_order'), DB::raw('max(products.updated_at) AS updated_at'))->first();
        $total = is_object($products) && is_numeric($products->total ?? null) ? (int) $products->total : 0;
        $madeToOrder = is_object($products) && is_numeric($products->made_to_order ?? null) ? (int) $products->made_to_order : 0;
        $productsUpdatedAt = is_object($products) && is_string($products->updated_at ?? null) ? CarbonImmutable::parse($products->updated_at) : null;

        $mapped = array_values(array_map(fn (Category $category): MappedCategory => new MappedCategory(
            $category->slug,
            $category->name,
            $category->parent_id === null ? null : $slugs->get($category->parent_id),
            self::summary($category->description),
            ($category->updated_at ?? now())->toImmutable(),
        ), $categories->all()));

        return new CatalogueMap($mapped, $total, $madeToOrder, max(1, config()->integer('shop.seo.sitemap_page_size')), self::latest($productsUpdatedAt, $mapped));
    }

    /** @return Builder<Product> */
    private function visibleProducts(Store $store): Builder
    {
        return Product::query()->visibleIn($store)->select(self::PRODUCT_COLUMNS);
    }

    /** @param  list<MappedCategory>  $categories */
    private static function latest(?CarbonImmutable $productsUpdatedAt, array $categories): ?CarbonImmutable
    {
        $latest = $productsUpdatedAt;

        foreach ($categories as $category) {
            if ($latest === null || $category->updatedAt->greaterThan($latest)) {
                $latest = $category->updatedAt;
            }
        }

        return $latest;
    }

    /**
     * @param  array<mixed>  $cached
     * @return list<MappedProduct>|null
     */
    private static function productsFromCache(array $cached): ?array
    {
        $products = [];

        foreach ($cached as $item) {
            $product = is_array($item) ? MappedProduct::fromCache($item) : null;

            if ($product === null) {
                return null;
            }

            $products[] = $product;
        }

        return $products;
    }

    private function key(Store $store, string $part): string
    {
        $version = $this->cache->get(self::VERSION_KEY);

        return sprintf('catalogue_map:%d:%d:%s', is_numeric($version) ? (int) $version : 0, $store->id, $part);
    }

    private function ttl(): int
    {
        return config()->integer('shop.seo.catalogue_map_ttl');
    }

    private static function summary(?string $text): ?string
    {
        $text = Str::squish($text ?? '');

        return $text === '' ? null : Str::limit($text, self::SUMMARY_LENGTH, '…', preserveWords: true);
    }
}
