<?php

namespace App\Carts;

use App\Enums\Currency;
use App\Models\Cart;
use App\Support\Money\Money;

final readonly class CartSummary
{
    /** @param  list<CartLine>  $lines */
    public function __construct(
        public Cart $cart,
        public array $lines,
        public Currency $currency,
        public Money $subtotal,
        public Money $shipping,
        public Money $total,
    ) {}

    public function isEmpty(): bool
    {
        return $this->lines === [];
    }

    /** @return list<CartLine> */
    public function unavailableLines(): array
    {
        return array_values(array_filter($this->lines, fn (CartLine $line): bool => ! $line->isAvailable()));
    }

    public function itemsCount(): int
    {
        return array_sum(array_map(fn (CartLine $line): int => $line->quantity, $this->lines));
    }
}
