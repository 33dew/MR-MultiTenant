<?php

namespace App\Http\Resources;

use App\Media\MediaVariant;
use App\Models\Media;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Media
 */
final class MediaResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'url' => $this->displayUrl(),
            'alt' => $this->alt,
            /** @var int|null */
            'width' => $this->width,
            /** @var int|null */
            'height' => $this->height,
            /** @var array{x: int, y: int}|null */
            'focal_point' => $this->focal_x === null || $this->focal_y === null ? null : ['x' => $this->focal_x, 'y' => $this->focal_y],
            /** @var list<array{width: int, height: int, url: string}> */
            'variants' => array_map(fn (MediaVariant $variant): array => [
                'width' => $variant->width,
                'height' => $variant->height,
                'url' => $this->variantUrl($variant),
            ], $this->variants),
        ];
    }
}
