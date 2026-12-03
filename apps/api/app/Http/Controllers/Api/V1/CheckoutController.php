<?php

namespace App\Http\Controllers\Api\V1;

use App\Carts\CartChanged;
use App\Carts\CartClosed;
use App\Http\Controllers\Controller;
use App\Http\Requests\CheckoutRequest;
use App\Http\Resources\OrderResource;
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
     */
    public function __invoke(CheckoutRequest $request, PlaceOrder $placeOrder, CurrentStore $currentStore): JsonResponse
    {
        $placed = $placeOrder($currentStore->require(), $request->details());

        if ($placed->wasCreated) {
            return (new OrderResource($placed->order))->response()->setStatusCode(Response::HTTP_CREATED);
        }

        return (new OrderResource($placed->order))->response();
    }
}
