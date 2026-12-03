<?php

namespace App\Http\Controllers\Api\V1;

use App\Carts\Actions\ChangeCartItems;
use App\Carts\CartClosed;
use App\Carts\CartPricing;
use App\Http\Controllers\Controller;
use App\Http\Requests\Cart\AddCartItemRequest;
use App\Http\Requests\Cart\UpdateCartItemRequest;
use App\Http\Resources\CartResource;
use App\Models\Cart;
use App\Stores\CurrentStore;

final class CartItemController extends Controller
{
    public function __construct(
        private readonly CurrentStore $currentStore,
        private readonly CartPricing $pricing,
        private readonly ChangeCartItems $items,
    ) {}

    /**
     * @throws CartClosed
     */
    public function store(AddCartItemRequest $request, Cart $cart): CartResource
    {
        $store = $this->currentStore->require();

        return $this->resource($this->items->add($cart, $store, $request->productId(), $request->quantity()));
    }

    /**
     * @throws CartClosed
     */
    public function update(UpdateCartItemRequest $request, Cart $cart, int $product): CartResource
    {
        $store = $this->currentStore->require();

        return $this->resource($this->items->update($cart, $store, $product, $request->quantity()));
    }

    /**
     * @throws CartClosed
     */
    public function destroy(Cart $cart, int $product): CartResource
    {
        return $this->resource($this->items->remove($cart, $product));
    }

    private function resource(Cart $cart): CartResource
    {
        return new CartResource($this->pricing->summarize($cart, $this->currentStore->require()));
    }
}
