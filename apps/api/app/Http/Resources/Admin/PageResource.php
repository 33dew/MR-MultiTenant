<?php

namespace App\Http\Resources\Admin;

use App\Models\StorePage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin StorePage
 */
final class PageResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'store_id' => $this->store_id,
            'slug' => $this->slug,
            'title' => $this->title,
            'version' => $this->version,
            'draft' => $this->draft,
            'published' => $this->published,
            'published_version' => $this->published_version,
            'is_published' => $this->isPublished(),
            'has_unpublished_changes' => $this->hasUnpublishedChanges(),
            'published_at' => $this->published_at,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
