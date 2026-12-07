<?php

namespace App\Models;

use App\Models\Concerns\BelongsToStore;
use App\Seo\CatalogueMapObserver;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\ObservedBy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property list<string> $social_links
 */
#[ObservedBy(CatalogueMapObserver::class)]
#[Fillable([
    'title_template',
    'meta_description',
    'og_image_media_id',
    'is_indexable',
    'organization_name',
    'vat_id',
    'street_address',
    'postal_code',
    'city',
    'country_code',
    'email',
    'phone',
    'social_links',
])]
class StoreSeoSettings extends Model
{
    use BelongsToStore;

    public const string TITLE_PLACEHOLDER = '{title}';

    public const string STORE_PLACEHOLDER = '{store}';

    /** @var array<string, mixed> */
    protected $attributes = [
        'is_indexable' => true,
        'social_links' => '[]',
    ];

    /** @return BelongsTo<Media, $this> */
    public function ogImage(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'og_image_media_id');
    }

    /** @return list<string> */
    public function socialLinks(): array
    {
        return array_values(array_filter($this->social_links, is_string(...)));
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'og_image_media_id' => 'integer',
            'is_indexable' => 'boolean',
            'social_links' => 'array',
        ];
    }
}
