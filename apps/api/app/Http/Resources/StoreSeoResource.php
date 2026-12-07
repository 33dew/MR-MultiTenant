<?php

namespace App\Http\Resources;

use App\Models\StoreSeoSettings;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin StoreSeoSettings
 */
final class StoreSeoResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'title_template' => $this->title_template,
            'meta_description' => $this->meta_description,
            'og_image' => $this->og_image_media_id === null ? null : new SharingImageResource($this->ogImage),
            'is_indexable' => (bool) $this->is_indexable,
            'organization' => [
                'name' => $this->organization_name,
                'vat_id' => $this->vat_id,
                'street_address' => $this->street_address,
                'postal_code' => $this->postal_code,
                'city' => $this->city,
                'country_code' => $this->country_code,
                'email' => $this->email,
                'phone' => $this->phone,
                'social_links' => $this->socialLinks(),
            ],
        ];
    }
}
