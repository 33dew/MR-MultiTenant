<?php

namespace App\Newsletter\Actions;

use App\Enums\NewsletterEventType;
use App\Enums\NewsletterStatus;
use App\Models\NewsletterSubscription;
use App\Models\Store;
use App\Newsletter\ConsentContext;
use App\Newsletter\NewsletterLinkInvalid;
use App\Newsletter\NewsletterTokens;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

final readonly class Unsubscribe
{
    public function __construct(private NewsletterTokens $tokens) {}

    /** @throws NewsletterLinkInvalid */
    public function __invoke(Store $store, string $token, ConsentContext $context): NewsletterSubscription
    {
        $id = $this->tokens->subscriptionIdOf($token);

        if ($id === null) {
            throw NewsletterLinkInvalid::make();
        }

        return DB::transaction(function () use ($store, $id, $token, $context): NewsletterSubscription {
            $subscription = $store->newsletterSubscriptions()->lockForUpdate()->find($id);

            if ($subscription === null || ! $this->tokens->verifiesUnsubscribe($subscription, $token)) {
                throw NewsletterLinkInvalid::make();
            }

            if ($subscription->status === NewsletterStatus::Unsubscribed) {
                return $subscription;
            }

            $subscription->forceFill([
                'status' => NewsletterStatus::Unsubscribed,
                'unsubscribed_at' => CarbonImmutable::now(),
                'confirm_token_hash' => null,
                'confirm_token' => null,
                'confirm_token_expires_at' => null,
            ])->save();

            $subscription->events()->create([
                'type' => NewsletterEventType::Unsubscribed,
                'ip_address' => $context->ipAddress,
            ]);

            return $subscription;
        });
    }
}
