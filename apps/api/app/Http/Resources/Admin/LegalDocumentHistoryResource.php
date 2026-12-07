<?php

namespace App\Http\Resources\Admin;

use App\Http\Resources\LegalDocumentSummaryResource;
use App\Legal\LegalDocumentStatus;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property LegalDocumentStatus $resource
 */
final class LegalDocumentHistoryResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $latest = $this->resource->latest();

        return [
            'type' => $this->resource->type,
            'default_title' => $this->resource->type->title(),
            /** @var int|null */
            'current_version' => $this->resource->current?->version,
            'latest' => $latest === null ? null : new LegalDocumentResource($latest),
            'versions' => LegalDocumentSummaryResource::collection($this->resource->versions),
        ];
    }
}
