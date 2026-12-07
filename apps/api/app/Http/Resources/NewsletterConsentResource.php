<?php

namespace App\Http\Resources;

use App\Models\NewsletterConsentEvent;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin NewsletterConsentEvent */
final class NewsletterConsentResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'version' => (int) $this->consent_version,
            'text' => (string) $this->consent_text,
        ];
    }
}
