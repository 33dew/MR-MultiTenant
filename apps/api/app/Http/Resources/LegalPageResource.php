<?php

namespace App\Http\Resources;

use App\Legal\LegalPage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property LegalPage $resource
 */
final class LegalPageResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            ...(new LegalDocumentResource($this->resource->current))->toArray($request),
            'upcoming' => $this->resource->upcoming === null ? null : new LegalDocumentResource($this->resource->upcoming),
        ];
    }
}
