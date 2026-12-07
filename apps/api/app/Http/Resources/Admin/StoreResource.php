<?php

namespace App\Http\Resources\Admin;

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
            'is_active' => $this->is_active,
            'currency' => $this->currency,
            'locale' => $this->locale,
            'order_number_prefix' => $this->order_number_prefix,
            'theme' => [
                'accent' => $this->themeValue('accent'),
                'accent_dark' => $this->themeValue('accent_dark'),
                'preset' => $this->themePreset(),
            ],
            'logo_url' => $this->logoUrl(),
            'domains' => StoreDomainResource::collection($this->whenLoaded('domains')),
            'title_template' => $this->whenLoaded(
                'seoSettings',
                fn (StoreSeoSettings $seo): ?string => $seo->title_template,
            ),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
