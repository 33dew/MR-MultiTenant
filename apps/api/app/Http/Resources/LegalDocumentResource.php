<?php

namespace App\Http\Resources;

use App\Legal\LegalMarkdown;
use App\Models\LegalDocument;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin LegalDocument
 */
final class LegalDocumentResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'type' => $this->type,
            'title' => $this->title,
            'version' => $this->version,
            /** @format date */
            'effective_from' => $this->effective_from->toDateString(),
            'html' => LegalMarkdown::toHtml($this->body),
        ];
    }
}
