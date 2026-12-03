<?php

namespace App\Http\Resources\Admin;

use App\Models\ProductStore;
use App\Models\Store;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Store
 *
 * @property Store $resource
 */
final class ProductStoreResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $assignment = $this->resource->getRelation('pivot');

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'is_visible' => $assignment instanceof ProductStore ? $assignment->is_visible : null,
            'position' => $assignment instanceof ProductStore ? $assignment->position : null,
        ];
    }
}
