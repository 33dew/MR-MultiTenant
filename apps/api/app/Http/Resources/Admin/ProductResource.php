<?php

namespace App\Http\Resources\Admin;

use App\Http\Resources\MoneyResource;
use App\Http\Resources\ProductImageResource;
use App\Http\Resources\ProductQuestionResource;
use App\Http\Resources\ProductSpecResource;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Product
 */
final class ProductResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'sku' => $this->sku,
            'description' => $this->description,
            'status' => $this->status,
            'price' => new MoneyResource($this->price),
            'stock_quantity' => $this->stock_quantity,
            'availability' => $this->availability(),
            'lead_time_days' => $this->lead_time_days,
            'meta_title' => $this->meta_title,
            'meta_description' => $this->meta_description,
            'specs' => ProductSpecResource::collection($this->specs),
            'faq' => ProductQuestionResource::collection($this->faq),
            'stores' => ProductStoreResource::collection($this->whenLoaded('stores')),
            'categories' => CategoryResource::collection($this->whenLoaded('categories')),
            'images' => ProductImageResource::collection($this->whenLoaded('images')),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
