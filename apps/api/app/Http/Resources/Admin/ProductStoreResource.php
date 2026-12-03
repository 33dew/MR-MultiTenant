<?php

namespace App\Http\Resources\Admin;

use App\Models\ProductStore;
use App\Models\Store;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use LogicException;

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

        if (! $assignment instanceof ProductStore) {
            throw new LogicException('A product store must be loaded through the product_store pivot.');
        }

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'is_visible' => (bool) $assignment->is_visible,
            'position' => (int) $assignment->position,
        ];
    }
}
