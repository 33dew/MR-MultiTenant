<?php

namespace App\Models;

use App\Enums\Currency;
use App\Enums\ThemePreset;
use Database\Factories\StoreFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Facades\Storage;

#[Fillable(['slug', 'name', 'is_primary', 'is_active', 'currency', 'locale', 'order_number_prefix', 'theme'])]
class Store extends Model
{
    /** @use HasFactory<StoreFactory> */
    use HasFactory;

    /** @var array<string, mixed> */
    protected $attributes = [
        'is_primary' => false,
        'is_active' => true,
        'currency' => 'PLN',
        'locale' => 'pl',
        'theme' => '{}',
    ];

    /** @return HasMany<StoreDomain, $this> */
    public function domains(): HasMany
    {
        return $this->hasMany(StoreDomain::class);
    }

    /** @return BelongsToMany<Product, $this, ProductStore, 'pivot'> */
    public function products(): BelongsToMany
    {
        return $this->belongsToMany(Product::class)
            ->using(ProductStore::class)
            ->withPivot(['is_visible', 'position']);
    }

    /** @return HasMany<Category, $this> */
    public function categories(): HasMany
    {
        return $this->hasMany(Category::class);
    }

    /** @return HasMany<StorePage, $this> */
    public function pages(): HasMany
    {
        return $this->hasMany(StorePage::class);
    }

    /** @return HasMany<LegalDocument, $this> */
    public function legalDocuments(): HasMany
    {
        return $this->hasMany(LegalDocument::class);
    }

    /** @return HasMany<NewsletterSubscription, $this> */
    public function newsletterSubscriptions(): HasMany
    {
        return $this->hasMany(NewsletterSubscription::class);
    }

    /** @return HasOne<StoreSeoSettings, $this> */
    public function seoSettings(): HasOne
    {
        return $this->hasOne(StoreSeoSettings::class);
    }

    public function isIndexable(): bool
    {
        return $this->loadMissing('seoSettings')->seoSettings->is_indexable ?? true;
    }

    public function themeValue(string $key): ?string
    {
        $theme = $this->getAttribute('theme');
        $value = is_array($theme) ? ($theme[$key] ?? null) : null;

        return is_string($value) ? $value : null;
    }

    public function themePreset(): ThemePreset
    {
        return ThemePreset::tryFrom($this->themeValue('preset') ?? '') ?? ThemePreset::Druk;
    }

    public function url(): ?string
    {
        $domain = $this->domains->firstWhere('is_primary', true) ?? $this->domains->first();
        $scheme = parse_url(config()->string('app.url'), PHP_URL_SCHEME);

        return $domain === null ? null : (is_string($scheme) ? $scheme : 'https').'://'.$domain->host;
    }

    public function logoUrl(): ?string
    {
        $path = $this->themeValue('logo_path');

        return $path === null ? null : Storage::disk('public')->url($path);
    }

    /** @param  Builder<self>  $query */
    #[Scope]
    protected function active(Builder $query): void
    {
        $query->where('is_active', true);
    }

    /** @param  Builder<self>  $query */
    #[Scope]
    protected function forHost(Builder $query, string $host): void
    {
        $query->whereHas('domains', function (Builder $domains) use ($host): void {
            $domains->where('host', StoreDomain::normalizeHost($host));
        });
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'is_primary' => 'boolean',
            'is_active' => 'boolean',
            'currency' => Currency::class,
            'theme' => 'array',
        ];
    }
}
