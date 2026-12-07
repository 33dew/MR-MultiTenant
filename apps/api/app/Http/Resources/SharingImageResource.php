<?php

namespace App\Http\Resources;

use App\Media\MediaVariant;
use App\Models\Media;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Media
 */
final class SharingImageResource extends JsonResource
{
    public const int MIN_WIDTH = 1200;

    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $variant = $this->variant();

        return [
            'id' => $this->id,
            'url' => $variant === null ? null : $this->variantUrl($variant),
            'width' => $variant === null ? $this->width : $variant->width,
            'height' => $variant === null ? $this->height : $variant->height,
            'alt' => $this->alt,
        ];
    }

    private function variant(): ?MediaVariant
    {
        $variants = $this->variants;
        usort($variants, fn (MediaVariant $a, MediaVariant $b): int => $a->width <=> $b->width);

        foreach ($variants as $variant) {
            if ($variant->width >= self::MIN_WIDTH) {
                return $variant;
            }
        }

        $largest = end($variants);

        return $largest === false ? null : $largest;
    }
}
