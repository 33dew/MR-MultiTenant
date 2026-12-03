<?php

namespace App\Models;

use App\Casts\MoneyCast;
use App\Enums\Currency;
use App\Enums\ProductAvailability;
use App\Enums\ProductStatus;
use App\Stores\CurrentStore;
use App\Support\Money\Money;
use Database\Factories\ProductFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Query\JoinClause;

/**
 * @property Money $price
 */
#[Fillable(['name', 'slug', 'sku', 'description', 'status', 'price', 'stock_quantity'])]
class Product extends Model
{
    /** @use HasFactory<ProductFactory> */
    use HasFactory, SoftDeletes;

    /** @var array<string, mixed> */
    protected $attributes = [
        'status' => 'draft',
        'currency' => 'PLN',
    ];

    /** @return BelongsToMany<Store, $this, ProductStore, 'pivot'> */
    public function stores(): BelongsToMany
    {
        return $this->belongsToMany(Store::class)
            ->using(ProductStore::class)
            ->withPivot(['is_visible', 'position']);
    }

    /** @return BelongsToMany<Category, $this> */
    public function categories(): BelongsToMany
    {
        return $this->belongsToMany(Category::class);
    }

    /** @return HasMany<ProductImage, $this> */
    public function images(): HasMany
    {
        return $this->hasMany(ProductImage::class)->orderBy('position')->orderBy('id');
    }

    /**
     * @param  Builder<self>  $query
     * @param  mixed  $value
     * @param  string|null  $field
     * @return Builder<self>
     */
    public function resolveRouteBindingQuery($query, $value, $field = null): Builder
    {
        $query = $query->where($field ?? $this->getRouteKeyName(), $value);
        $store = app(CurrentStore::class)->get();

        return $store === null ? $query : $query->assignedTo($store);
    }

    public function availability(): ProductAvailability
    {
        return ProductAvailability::forStock($this->stock_quantity);
    }

    /** @param  Builder<self>  $query */
    #[Scope]
    protected function visibleIn(Builder $query, Store $store): void
    {
        $query
            ->select($this->qualifyColumn('*'))
            ->join('product_store', function (JoinClause $join) use ($store): void {
                $join->on('product_store.product_id', '=', $this->qualifyColumn('id'))
                    ->where('product_store.store_id', $store->id)
                    ->where('product_store.is_visible', true);
            })
            ->where($this->qualifyColumn('status'), ProductStatus::Active);
    }

    /** @param  Builder<self>  $query */
    #[Scope]
    protected function assignedTo(Builder $query, Store $store): void
    {
        $query->whereHas('stores', function (Builder $stores) use ($store): void {
            $stores->whereKey($store->id);
        });
    }

    /** @param  Builder<self>  $query */
    #[Scope]
    protected function search(Builder $query, string $term): void
    {
        $pattern = '%'.addcslashes($term, '\\%_').'%';

        $query->where(function (Builder $query) use ($pattern): void {
            $query->whereLike($this->qualifyColumn('name'), $pattern)
                ->orWhereLike($this->qualifyColumn('sku'), $pattern);
        });
    }

    /**
     * @param  Builder<self>  $query
     * @param  list<int>  $categoryIds
     */
    #[Scope]
    protected function inCategories(Builder $query, array $categoryIds): void
    {
        $query->whereHas('categories', function (Builder $categories) use ($categoryIds): void {
            $categories->whereKey($categoryIds);
        });
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'status' => ProductStatus::class,
            'currency' => Currency::class,
            'price' => MoneyCast::class,
            'stock_quantity' => 'integer',
        ];
    }
}
