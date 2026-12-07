<?php

namespace App\Http\Resources;

use App\Seo\SlugRedirect;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property SlugRedirect $resource
 */
final class SlugRedirectResource extends JsonResource
{
    /** @return array{slug: string} */
    public function toArray(Request $request): array
    {
        return ['slug' => $this->resource->slug];
    }
}
