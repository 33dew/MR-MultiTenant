<?php

namespace App\Newsletter;

use App\Models\NewsletterSubscription;
use App\Models\Store;
use Carbon\CarbonImmutable;
use Illuminate\Container\Attributes\Config;
use Illuminate\Support\Str;

final readonly class NewsletterTokens
{
    public function __construct(
        #[Config('app.key')]
        private string $key,
    ) {}

    public function confirmation(): string
    {
        return Str::random(48);
    }

    public function hash(string $token): string
    {
        return hash('sha256', $token);
    }

    /** @throws NewsletterLinkInvalid */
    public function subscriptionOfConfirmToken(Store $store, string $confirmToken, CarbonImmutable $now, bool $lock = false): NewsletterSubscription
    {
        $subscription = $store->newsletterSubscriptions()
            ->where('confirm_token_hash', $this->hash($confirmToken))
            ->when($lock, fn ($query) => $query->lockForUpdate())
            ->first();

        if ($subscription === null || $subscription->confirmTokenExpired($now)) {
            throw NewsletterLinkInvalid::make();
        }

        return $subscription;
    }

    public function unsubscribe(NewsletterSubscription $subscription): string
    {
        return $subscription->id.'.'.$this->signature($subscription);
    }

    public function subscriptionIdOf(string $unsubscribeToken): ?int
    {
        if (preg_match('/^([1-9][0-9]{0,18})\.[0-9a-f]{64}$/', $unsubscribeToken, $matches) !== 1) {
            return null;
        }

        return (int) $matches[1];
    }

    public function verifiesUnsubscribe(NewsletterSubscription $subscription, string $unsubscribeToken): bool
    {
        return hash_equals($this->unsubscribe($subscription), $unsubscribeToken);
    }

    private function signature(NewsletterSubscription $subscription): string
    {
        return hash_hmac('sha256', "newsletter-unsubscribe|{$subscription->id}|{$subscription->store_id}|{$subscription->email}", $this->key);
    }
}
