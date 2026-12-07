<?php

namespace App\Newsletter\Actions;

use App\Enums\NewsletterEventType;
use App\Enums\NewsletterStatus;
use App\Mail\NewsletterWelcome;
use App\Models\NewsletterSubscription;
use App\Models\Store;
use App\Newsletter\ConsentContext;
use App\Newsletter\NewsletterLinkInvalid;
use App\Newsletter\NewsletterTokens;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;

final readonly class ConfirmSubscription
{
    public function __construct(private NewsletterTokens $tokens) {}

    /** @throws NewsletterLinkInvalid */
    public function __invoke(Store $store, string $token, ConsentContext $context): NewsletterSubscription
    {
        [$subscription, $confirmed] = DB::transaction(function () use ($store, $token, $context): array {
            $now = CarbonImmutable::now();
            $subscription = $this->tokens->subscriptionOfConfirmToken($store, $token, $now, lock: true);

            if ($subscription->status === NewsletterStatus::Confirmed) {
                return [$subscription, false];
            }

            $request = $subscription->latestRequest;

            if ($subscription->status !== NewsletterStatus::Pending || $request === null) {
                throw NewsletterLinkInvalid::make();
            }

            $subscription->forceFill([
                'status' => NewsletterStatus::Confirmed,
                'confirm_token' => null,
                'confirmed_at' => $now,
            ])->save();

            $subscription->events()->create([
                'type' => NewsletterEventType::Confirmed,
                'request_event_id' => $request->id,
                'consent_version' => $request->consent_version,
                'consent_text' => $request->consent_text,
                'ip_address' => $context->ipAddress,
            ]);

            return [$subscription, true];
        });

        if ($confirmed) {
            $mail = NewsletterWelcome::for($store, $this->tokens->unsubscribe($subscription));

            if ($mail !== null) {
                Mail::to($subscription->email)->queue($mail);
            }
        }

        return $subscription;
    }
}
