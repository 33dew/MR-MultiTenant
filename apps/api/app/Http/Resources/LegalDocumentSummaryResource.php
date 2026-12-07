<?php

namespace App\Http\Resources;

use App\Models\LegalDocument;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin LegalDocument
 */
final class LegalDocumentSummaryResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type,
            'title' => $this->title,
            'version' => $this->version,
            /** @format date */
            'effective_from' => $this->effective_from->toDateString(),
            'is_template' => $this->is_template,
            'created_at' => $this->created_at,
        ];
    }
}
