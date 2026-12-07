<?php

namespace App\Http\Resources\Admin;

use App\Models\NewsletterSubscription;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin NewsletterSubscription */
final class NewsletterSubscriptionResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'email' => $this->email,
            'status' => $this->status,
            'source' => $this->source,
            'requested_at' => $this->requested_at->toIso8601String(),
            'confirmed_at' => $this->confirmed_at?->toIso8601String(),
            'unsubscribed_at' => $this->unsubscribed_at?->toIso8601String(),
        ];
    }
}
