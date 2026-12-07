<?php

namespace App\Http\Resources;

use App\Models\Store;
use App\Models\StoreSeoSettings;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Store
 */
final class StoreResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'is_primary' => $this->is_primary,
            'currency' => $this->currency,
            'locale' => $this->locale,
            'theme' => [
                'accent' => $this->themeValue('accent'),
                'accent_dark' => $this->themeValue('accent_dark'),
                'preset' => $this->themePreset(),
            ],
            'logo_url' => $this->logoUrl(),
            'url' => $this->url(),
            'seo' => new StoreSeoResource($this->seoSettings ?? new StoreSeoSettings),
        ];
    }
}
