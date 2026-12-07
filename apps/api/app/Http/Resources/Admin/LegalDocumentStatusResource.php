<?php

namespace App\Http\Resources\Admin;

use App\Http\Resources\LegalDocumentSummaryResource;
use App\Legal\LegalDocumentStatus;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property LegalDocumentStatus $resource
 */
final class LegalDocumentStatusResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'type' => $this->resource->type,
            'default_title' => $this->resource->type->title(),
            'current' => $this->resource->current === null ? null : new LegalDocumentSummaryResource($this->resource->current),
            'upcoming' => $this->resource->upcoming === null ? null : new LegalDocumentSummaryResource($this->resource->upcoming),
        ];
    }
}
