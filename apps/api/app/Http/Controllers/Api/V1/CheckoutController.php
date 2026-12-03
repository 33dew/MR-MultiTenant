<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\CheckoutRequest;
use App\Http\Resources\OrderResource;
use App\Orders\Actions\PlaceOrder;
use App\Stores\CurrentStore;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;

final class CheckoutController extends Controller
{
    public function __invoke(CheckoutRequest $request, PlaceOrder $placeOrder, CurrentStore $currentStore): JsonResponse
    {
        $placed = $placeOrder($currentStore->require(), $request->details());

        return (new OrderResource($placed->order))
            ->response()
            ->setStatusCode($placed->wasCreated ? Response::HTTP_CREATED : Response::HTTP_OK);
    }
}
