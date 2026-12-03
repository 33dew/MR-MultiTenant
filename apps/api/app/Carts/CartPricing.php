<?php

namespace App\Carts;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Product;
use App\Models\Store;
use App\Support\Money\Money;
use Illuminate\Support\Collection;

final readonly class CartPricing
{
    public function __construct(private ShippingRates $shipping) {}

    public function summarize(Cart $cart, Store $store, bool $lockProducts = false): CartSummary
    {
        $items = $cart->items()->get();
        $products = $this->products($items, $lockProducts);
        $visibleIds = $this->visibleProductIds($store, $products->keys()->all());

        $lines = [];

        foreach ($items as $item) {
            $product = $products->get($item->product_id);

            if ($product !== null) {
                $lines[] = $this->line($store, $product, $item->quantity, in_array($product->id, $visibleIds, true));
            }
        }

        $available = array_filter($lines, fn (CartLine $line): bool => $line->isAvailable());
        $subtotal = array_reduce(
            $available,
            fn (Money $sum, CartLine $line): Money => $sum->add($line->total),
            Money::zero($store->currency),
        );
        $shipping = $available === [] ? Money::zero($store->currency) : $this->shipping->flatRate($store->currency);

        return new CartSummary($cart, $lines, $store->currency, $subtotal, $shipping, $subtotal->add($shipping));
    }

    public static function problemFor(Store $store, Product $product, int $quantity, bool $visible): ?LineProblem
    {
        return match (true) {
            ! $visible, $product->trashed(), $product->currency !== $store->currency => LineProblem::Unavailable,
            $product->stock_quantity !== null && $product->stock_quantity < $quantity => LineProblem::InsufficientStock,
            default => null,
        };
    }

    private function line(Store $store, Product $product, int $quantity, bool $visible): CartLine
    {
        return new CartLine(
            product: $product,
            quantity: $quantity,
            unitPrice: $product->price,
            total: $product->price->multiply($quantity),
            problem: self::problemFor($store, $product, $quantity, $visible),
        );
    }

    /**
     * @param  Collection<int, CartItem>  $items
     * @return Collection<int, Product>
     */
    private function products(Collection $items, bool $lock): Collection
    {
        $query = Product::withTrashed()
            ->whereKey($items->pluck('product_id')->all())
            ->with(['images' => fn ($images) => $images->limit(1)])
            ->orderBy('id');

        if ($lock) {
            $query->lockForUpdate();
        }

        return $query->get()->keyBy('id');
    }

    /**
     * @param  array<int, int>  $productIds
     * @return list<int>
     */
    private function visibleProductIds(Store $store, array $productIds): array
    {
        if ($productIds === []) {
            return [];
        }

        return array_values(array_map(
            fn (mixed $id): int => is_numeric($id) ? (int) $id : 0,
            Product::query()->visibleIn($store)->whereIn('products.id', $productIds)->pluck('products.id')->all(),
        ));
    }
}
