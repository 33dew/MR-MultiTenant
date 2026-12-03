<?php

namespace App\Carts;

use App\Enums\Currency;
use App\Support\Money\Money;
use RuntimeException;

final readonly class ShippingRates
{
    public function flatRate(Currency $currency): Money
    {
        $amount = config("shop.shipping.flat_rates.{$currency->value}");

        if (! is_int($amount)) {
            throw new RuntimeException("No flat shipping rate is configured for {$currency->value}.");
        }

        return Money::of($amount, $currency);
    }
}
