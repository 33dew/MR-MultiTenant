<?php

namespace App\Http\Resources\Admin;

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
            'id' => $this->id,
            'type' => $this->type,
            'title' => $this->title,
            'version' => $this->version,
            /** @format date */
            'effective_from' => $this->effective_from->toDateString(),
            'is_template' => $this->is_template,
            'body' => $this->body,
            'html' => LegalMarkdown::toHtml($this->body),
            'created_at' => $this->created_at,
        ];
    }
}
