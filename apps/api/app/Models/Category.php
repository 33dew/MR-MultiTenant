<?php

namespace App\Models;

use App\Models\Collections\CategoryCollection;
use App\Models\Concerns\BelongsToStore;
use App\Seo\CatalogueMapObserver;
use Database\Factories\CategoryFactory;
use Illuminate\Database\Eloquent\Attributes\CollectedBy;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\ObservedBy;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[ObservedBy(CatalogueMapObserver::class)]
#[Fillable(['parent_id', 'name', 'slug', 'position', 'description', 'meta_title', 'meta_description'])]
#[CollectedBy(CategoryCollection::class)]
class Category extends Model
{
    use BelongsToStore;

    /** @use HasFactory<CategoryFactory> */
    use HasFactory;

    /** @var array<string, mixed> */
    protected $attributes = [
        'position' => 0,
    ];

    /** @return BelongsTo<self, $this> */
    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class);
    }

    /** @return HasMany<self, $this> */
    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id');
    }

    /** @return BelongsToMany<Product, $this> */
    public function products(): BelongsToMany
    {
        return $this->belongsToMany(Product::class);
    }

    /** @return HasMany<CategorySlugRedirect, $this> */
    public function slugRedirects(): HasMany
    {
        return $this->hasMany(CategorySlugRedirect::class);
    }

    /** @param  Builder<self>  $query */
    #[Scope]
    protected function ordered(Builder $query): void
    {
        $query->orderBy('position')->orderBy('name')->orderBy('id');
    }
}
