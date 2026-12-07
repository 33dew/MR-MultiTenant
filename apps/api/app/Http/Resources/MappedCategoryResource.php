<?php

namespace App\Http\Resources;

use App\Seo\MappedCategory;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property MappedCategory $resource
 */
final class MappedCategoryResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $category = $this->resource;

        return [
            'slug' => $category->slug,
            'name' => $category->name,
            'parent_slug' => $category->parentSlug,
            'description' => $category->description,
            'updated_at' => $category->updatedAt->toIso8601String(),
        ];
    }
}
