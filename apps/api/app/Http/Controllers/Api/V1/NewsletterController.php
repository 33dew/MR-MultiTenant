<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\NewsletterSource;
use App\Http\Controllers\Controller;
use App\Http\Requests\Newsletter\NewsletterTokenRequest;
use App\Http\Requests\Newsletter\SubscribeNewsletterRequest;
use App\Http\Resources\NewsletterConsentResource;
use App\Http\Resources\NewsletterSubscriptionResource;
use App\Newsletter\Actions\ConfirmSubscription;
use App\Newsletter\Actions\Unsubscribe;
use App\Newsletter\ConsentContext;
use App\Newsletter\NewsletterLinkInvalid;
use App\Newsletter\NewsletterOptIn;
use App\Newsletter\NewsletterTokens;
use App\Stores\CurrentStore;
use Carbon\CarbonImmutable;
use Illuminate\Http\Response;

final class NewsletterController extends Controller
{
    public function __construct(private readonly CurrentStore $currentStore) {}

    public function subscribe(SubscribeNewsletterRequest $request, NewsletterOptIn $newsletterOptIn): Response
    {
        if (! $request->isBot()) {
            $newsletterOptIn(
                $this->currentStore->require(),
                $request->email(),
                NewsletterSource::Form,
                ConsentContext::fromRequest($request),
            );
        }

        return response()->noContent();
    }

    /** @throws NewsletterLinkInvalid */
    public function consent(NewsletterTokenRequest $request, NewsletterTokens $tokens): NewsletterConsentResource
    {
        $subscription = $tokens->subscriptionOfConfirmToken($this->currentStore->require(), $request->token(), CarbonImmutable::now());

        return new NewsletterConsentResource($subscription->latestRequest ?? throw NewsletterLinkInvalid::make());
    }

    /** @throws NewsletterLinkInvalid */
    public function confirm(NewsletterTokenRequest $request, ConfirmSubscription $confirmSubscription): NewsletterSubscriptionResource
    {
        return new NewsletterSubscriptionResource(
            $confirmSubscription($this->currentStore->require(), $request->token(), ConsentContext::fromRequest($request)),
        );
    }

    /** @throws NewsletterLinkInvalid */
    public function unsubscribe(NewsletterTokenRequest $request, Unsubscribe $unsubscribe): NewsletterSubscriptionResource
    {
        return new NewsletterSubscriptionResource(
            $unsubscribe($this->currentStore->require(), $request->token(), ConsentContext::fromRequest($request)),
        );
    }
}
