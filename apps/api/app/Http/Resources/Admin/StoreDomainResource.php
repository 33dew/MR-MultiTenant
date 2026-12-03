<?php

namespace App\Http\Resources\Admin;

use App\Models\StoreDomain;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin StoreDomain
 */
final class StoreDomainResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'host' => $this->host,
            'is_primary' => $this->is_primary,
        ];
    }
}
