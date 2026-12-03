<?php

namespace App\Http\Controllers\Api\V1;

use App\Carts\Actions\OpenCart;
use App\Carts\CartPricing;
use App\Http\Controllers\Controller;
use App\Http\Resources\CartResource;
use App\Models\Cart;
use App\Models\Customer;
use App\Stores\CurrentStore;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;

final class CartController extends Controller
{
    public function __construct(
        private readonly CurrentStore $currentStore,
        private readonly CartPricing $pricing,
    ) {}

    public function store(OpenCart $openCart, #[CurrentUser('customer')] ?Customer $customer): JsonResponse
    {
        $cart = $openCart($customer);

        if ($cart->wasRecentlyCreated) {
            return $this->resource($cart)->response()->setStatusCode(Response::HTTP_CREATED);
        }

        return $this->resource($cart)->response();
    }

    public function show(Cart $cart): CartResource
    {
        return $this->resource($cart);
    }

    private function resource(Cart $cart): CartResource
    {
        return new CartResource($this->pricing->summarize($cart, $this->currentStore->require()));
    }
}
