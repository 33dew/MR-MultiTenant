<?php

namespace App\Http\Resources;

use App\Pages\PublishedPage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property PublishedPage $resource
 */
final class PageResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'slug' => $this->resource->slug,
            'title' => $this->resource->title,
            'published' => $this->resource->data,
            'published_at' => $this->resource->publishedAt,
        ];
    }
}
