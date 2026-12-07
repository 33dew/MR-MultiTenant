<?php

namespace App\Models;

use App\Enums\NewsletterEventType;
use App\Enums\NewsletterSource;
use App\Enums\NewsletterStatus;
use App\Models\Concerns\BelongsToStore;
use Carbon\CarbonImmutable;
use Database\Factories\NewsletterSubscriptionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * @property NewsletterStatus $status
 * @property NewsletterSource $source
 * @property string|null $confirm_token
 * @property CarbonImmutable|null $confirm_token_expires_at
 * @property CarbonImmutable $requested_at
 * @property CarbonImmutable|null $confirmed_at
 * @property CarbonImmutable|null $unsubscribed_at
 */
#[Fillable(['email', 'status', 'source', 'requested_at'])]
class NewsletterSubscription extends Model
{
    use BelongsToStore;

    /** @use HasFactory<NewsletterSubscriptionFactory> */
    use HasFactory;

    /** @var list<string> */
    protected $hidden = ['confirm_token_hash', 'confirm_token'];

    /** @return HasMany<NewsletterConsentEvent, $this> */
    public function events(): HasMany
    {
        return $this->hasMany(NewsletterConsentEvent::class);
    }

    /** @return HasOne<NewsletterConsentEvent, $this> */
    public function latestRequest(): HasOne
    {
        return $this->hasOne(NewsletterConsentEvent::class)->ofMany(
            ['id' => 'max'],
            fn (Builder $query): Builder => $query->where('type', NewsletterEventType::Requested),
        );
    }

    public function confirmTokenExpired(CarbonImmutable $now): bool
    {
        return $this->confirm_token_expires_at === null || $this->confirm_token_expires_at->lessThanOrEqualTo($now);
    }

    /** @param  Builder<self>  $query */
    #[Scope]
    protected function filtered(Builder $query, ?NewsletterStatus $status, ?string $search): void
    {
        if ($status !== null) {
            $query->where('status', $status);
        }

        if ($search !== null) {
            $query->whereLike('email', '%'.addcslashes(mb_strtolower($search), '\\%_').'%');
        }
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'status' => NewsletterStatus::class,
            'source' => NewsletterSource::class,
            'confirm_token' => 'encrypted',
            'confirm_token_expires_at' => 'immutable_datetime',
            'requested_at' => 'immutable_datetime',
            'confirmed_at' => 'immutable_datetime',
            'unsubscribed_at' => 'immutable_datetime',
        ];
    }
}
