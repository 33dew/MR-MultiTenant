<?php

namespace App\Http\Resources;

use App\Models\ProductImage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin ProductImage
 */
final class ProductImageResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $media = $this->media;

        return [
            'id' => $this->id,
            'media_id' => $this->media_id,
            'url' => $media->displayUrl(),
            /** @var string|null */
            'alt' => $media->alt === '' ? null : $media->alt,
            'position' => $this->position,
            'media' => new MediaResource($media),
        ];
    }
}
