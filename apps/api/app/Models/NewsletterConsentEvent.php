<?php

namespace App\Models;

use App\Enums\NewsletterEventType;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * @property NewsletterEventType $type
 * @property int|null $request_event_id
 * @property int|null $consent_version
 * @property string|null $consent_text
 * @property string|null $ip_address
 */
#[Fillable(['type', 'request_event_id', 'consent_version', 'consent_text', 'ip_address'])]
class NewsletterConsentEvent extends Model
{
    public const null UPDATED_AT = null;

    /** @return BelongsTo<NewsletterSubscription, $this> */
    public function subscription(): BelongsTo
    {
        return $this->belongsTo(NewsletterSubscription::class, 'newsletter_subscription_id');
    }

    /** @return HasOne<self, $this> */
    public function confirmation(): HasOne
    {
        return $this->hasOne(self::class, 'request_event_id')->where('type', NewsletterEventType::Confirmed);
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'type' => NewsletterEventType::class,
            'consent_version' => 'integer',
            'created_at' => 'datetime',
        ];
    }
}
