<?php

namespace App\Http\Controllers\Api\V1;

use App\Carts\CartChanged;
use App\Carts\CartClosed;
use App\Enums\NewsletterSource;
use App\Http\Controllers\Controller;
use App\Http\Requests\CheckoutRequest;
use App\Http\Resources\OrderResource;
use App\Legal\LegalAcceptanceOutdated;
use App\Newsletter\ConsentContext;
use App\Newsletter\NewsletterOptIn;
use App\Orders\Actions\PlaceOrder;
use App\Stores\CurrentStore;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;

final class CheckoutController extends Controller
{
    /**
     * @throws ModelNotFoundException
     * @throws CartClosed
     * @throws CartChanged
     * @throws LegalAcceptanceOutdated
     */
    public function __invoke(CheckoutRequest $request, PlaceOrder $placeOrder, NewsletterOptIn $newsletterOptIn, CurrentStore $currentStore): JsonResponse
    {
        $store = $currentStore->require();
        $placed = $placeOrder($store, $request->details());

        if ($placed->wasCreated) {
            if ($request->newsletterConsent()) {
                $newsletterOptIn($store, $placed->order->email, NewsletterSource::Checkout, ConsentContext::fromRequest($request));
            }

            return (new OrderResource($placed->order))->response()->setStatusCode(Response::HTTP_CREATED);
        }

        return (new OrderResource($placed->order))->response();
    }
}
