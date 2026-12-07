<?php

namespace App\Models;

use App\Casts\PageDataCast;
use App\Media\PageMediaUsage;
use App\Models\Concerns\BelongsToStore;
use App\Pages\PageData;
use Database\Factories\StorePageFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * @property PageData $draft
 * @property PageData|null $published
 */
#[Fillable(['slug', 'title', 'draft'])]
class StorePage extends Model
{
    use BelongsToStore;

    /** @use HasFactory<StorePageFactory> */
    use HasFactory;

    use SoftDeletes;

    public const string HOME = 'home';

    /** @var array<string, mixed> */
    protected $attributes = [
        'version' => 1,
    ];

    /** @return BelongsToMany<Media, $this> */
    public function media(): BelongsToMany
    {
        return $this->belongsToMany(Media::class, 'store_page_media')->withPivot(['in_draft', 'in_published']);
    }

    public function publishDraft(): void
    {
        $this->published = $this->draft;
        $this->published_title = $this->title;
        $this->published_version = $this->version;
        $this->published_at = now();
    }

    public function withdraw(): void
    {
        $this->published = null;
        $this->published_title = null;
        $this->published_version = null;
        $this->published_at = null;
    }

    public function isPublished(): bool
    {
        return $this->published !== null;
    }

    public function hasUnpublishedChanges(): bool
    {
        return $this->published_version !== $this->version;
    }

    protected static function booted(): void
    {
        static::saved(fn (self $page) => app(PageMediaUsage::class)->sync($page));
        static::deleted(fn (self $page) => app(PageMediaUsage::class)->sync($page));
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'draft' => PageDataCast::class,
            'published' => PageDataCast::class,
            'version' => 'integer',
            'published_version' => 'integer',
            'published_at' => 'datetime',
            'deleted_at' => 'datetime',
        ];
    }
}
