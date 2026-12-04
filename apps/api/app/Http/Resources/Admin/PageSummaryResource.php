<?php

namespace App\Http\Resources\Admin;

use App\Models\StorePage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin StorePage
 */
final class PageSummaryResource extends JsonResource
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
            'is_published' => $this->isPublished(),
            'has_unpublished_changes' => $this->hasUnpublishedChanges(),
            'published_at' => $this->published_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
