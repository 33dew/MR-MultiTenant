<?php

namespace App\Newsletter\Actions;

use App\Enums\NewsletterEventType;
use App\Enums\NewsletterSource;
use App\Enums\NewsletterStatus;
use App\Mail\NewsletterConfirmation;
use App\Models\NewsletterSubscription;
use App\Models\Store;
use App\Newsletter\ConsentContext;
use App\Newsletter\NewsletterConsent;
use App\Newsletter\NewsletterTokens;
use App\Newsletter\PendingConfirmation;
use App\Support\AdvisoryLock;
use Carbon\CarbonImmutable;
use Illuminate\Container\Attributes\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;

final readonly class RequestSubscription
{
    public function __construct(
        private NewsletterTokens $tokens,
        #[Config('shop.newsletter.confirm_ttl_hours')]
        private int $confirmTtlHours,
        #[Config('shop.newsletter.confirmation_mails_per_hour')]
        private int $mailsPerHour,
    ) {}

    public function __invoke(Store $store, string $email, NewsletterSource $source, ConsentContext $context): void
    {
        $email = mb_strtolower(trim($email));
        $limiterKey = 'newsletter-confirmation:'.$store->id.':'.hash('sha256', $email);

        if (RateLimiter::tooManyAttempts($limiterKey, $this->mailsPerHour)) {
            return;
        }

        $pending = DB::transaction(fn (): ?PendingConfirmation => $this->pendingConfirmation(
            $store,
            $email,
            $source,
            $context,
            NewsletterConsent::current($store),
            CarbonImmutable::now(),
        ));

        if ($pending === null) {
            return;
        }

        $mail = NewsletterConfirmation::for($store, $pending);

        if ($mail !== null) {
            RateLimiter::hit($limiterKey, 3600);
            Mail::to($email)->queue($mail);
        }
    }

    private function pendingConfirmation(
        Store $store,
        string $email,
        NewsletterSource $source,
        ConsentContext $context,
        NewsletterConsent $consent,
        CarbonImmutable $now,
    ): ?PendingConfirmation {
        $subscription = $this->lockedSubscription($store, $email);

        if ($subscription?->status === NewsletterStatus::Confirmed) {
            return null;
        }

        if ($subscription !== null) {
            $reused = $this->reusableConfirmation($subscription, $consent, $now);

            if ($reused !== null) {
                return $reused;
            }
        }

        $subscription ??= $store->newsletterSubscriptions()->make(['email' => $email]);
        $token = $this->tokens->confirmation();
        $expiresAt = $now->addHours($this->confirmTtlHours);

        $subscription->forceFill([
            'status' => NewsletterStatus::Pending,
            'source' => $source,
            'confirm_token_hash' => $this->tokens->hash($token),
            'confirm_token' => $token,
            'confirm_token_expires_at' => $expiresAt,
            'requested_at' => $now,
            'confirmed_at' => null,
            'unsubscribed_at' => null,
        ])->save();

        $subscription->events()->create([
            'type' => NewsletterEventType::Requested,
            'consent_version' => $consent->version,
            'consent_text' => $consent->text,
            'ip_address' => $context->ipAddress,
        ]);

        return new PendingConfirmation($token, $expiresAt, $consent->text);
    }

    private function lockedSubscription(Store $store, string $email): ?NewsletterSubscription
    {
        $find = fn (): ?NewsletterSubscription => $store->newsletterSubscriptions()
            ->where('email', $email)
            ->lockForUpdate()
            ->first();

        $subscription = $find();

        if ($subscription !== null) {
            return $subscription;
        }

        AdvisoryLock::forTransaction("newsletter:{$store->id}:{$email}");

        return $find();
    }

    private function reusableConfirmation(NewsletterSubscription $subscription, NewsletterConsent $consent, CarbonImmutable $now): ?PendingConfirmation
    {
        $request = $subscription->latestRequest;

        if (
            $subscription->status !== NewsletterStatus::Pending
            || $subscription->confirm_token === null
            || $subscription->confirm_token_expires_at === null
            || $subscription->confirmTokenExpired($now)
            || $request?->consent_version !== $consent->version
        ) {
            return null;
        }

        return new PendingConfirmation($subscription->confirm_token, $subscription->confirm_token_expires_at, $request->consent_text ?? $consent->text);
    }
}
