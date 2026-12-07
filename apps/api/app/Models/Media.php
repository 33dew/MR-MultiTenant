<?php

namespace App\Models;

use App\Enums\MediaStatus;
use App\Media\MediaVariant;
use Database\Factories\MediaFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Query\Builder as QueryBuilder;
use Illuminate\Support\Facades\Storage;

/**
 * @property list<MediaVariant> $variants
 * @property MediaStatus $status
 */
#[Fillable(['disk', 'path', 'original_name', 'mime_type', 'size', 'width', 'height', 'alt', 'focal_x', 'focal_y'])]
class Media extends Model
{
    /** @use HasFactory<MediaFactory> */
    use HasFactory;

    public const string ORIGINALS_DISK = 'local';

    public const string VARIANTS_DISK = 'public';

    /** @var array<string, mixed> */
    protected $attributes = [
        'disk' => self::ORIGINALS_DISK,
        'alt' => '',
        'variants' => '[]',
        'status' => 'processing',
    ];

    /** @return HasMany<ProductImage, $this> */
    public function productImages(): HasMany
    {
        return $this->hasMany(ProductImage::class);
    }

    /** @return BelongsToMany<StorePage, $this> */
    public function pages(): BelongsToMany
    {
        return $this->belongsToMany(StorePage::class, 'store_page_media')->withPivot(['in_draft', 'in_published']);
    }

    public function largestVariant(): ?MediaVariant
    {
        $variants = $this->variants;
        usort($variants, fn (MediaVariant $a, MediaVariant $b): int => $a->width <=> $b->width);

        return $variants === [] ? null : $variants[array_key_last($variants)];
    }

    public function displayUrl(): ?string
    {
        $largest = $this->largestVariant();

        return $largest === null ? null : $this->variantUrl($largest);
    }

    public function variantUrl(MediaVariant $variant): string
    {
        return Storage::disk(self::VARIANTS_DISK)->url($variant->path);
    }

    public function directory(): string
    {
        return dirname($this->path);
    }

    public function isReady(): bool
    {
        return $this->status === MediaStatus::Ready;
    }

    /** @param  list<MediaVariant>  $variants */
    public function markReady(array $variants, int $width, int $height): void
    {
        $this->variants = $variants;
        $this->width = max(1, $width);
        $this->height = max(1, $height);
        $this->status = MediaStatus::Ready;
    }

    /** @param  Builder<self>  $query */
    #[Scope]
    protected function ready(Builder $query): void
    {
        $query->where('status', MediaStatus::Ready);
    }

    /** @param  Builder<self>  $query */
    #[Scope]
    protected function search(Builder $query, string $term): void
    {
        $pattern = '%'.addcslashes($term, '\\%_').'%';

        $query->where(function (Builder $query) use ($pattern): void {
            $query->whereLike('original_name', $pattern)->orWhereLike('alt', $pattern);
        });
    }

    /** @param  Builder<self>  $query */
    #[Scope]
    protected function publishedIn(Builder $query, Store $store): void
    {
        $query->whereExists(function (QueryBuilder $usage) use ($store): void {
            $usage->selectRaw('1')
                ->from('store_page_media')
                ->join('store_pages', 'store_pages.id', '=', 'store_page_media.store_page_id')
                ->whereColumn('store_page_media.media_id', 'media.id')
                ->where('store_page_media.in_published', true)
                ->where('store_pages.store_id', $store->id)
                ->whereNull('store_pages.deleted_at');
        });
    }

    /** @return Attribute<list<MediaVariant>, list<MediaVariant>> */
    protected function variants(): Attribute
    {
        return Attribute::make(
            get: fn (mixed $value): array => MediaVariant::listFromJson(is_string($value) ? $value : '[]'),
            set: fn (array $variants): string => MediaVariant::listToJson($variants),
        );
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'size' => 'integer',
            'width' => 'integer',
            'height' => 'integer',
            'focal_x' => 'integer',
            'focal_y' => 'integer',
            'status' => MediaStatus::class,
        ];
    }
}
