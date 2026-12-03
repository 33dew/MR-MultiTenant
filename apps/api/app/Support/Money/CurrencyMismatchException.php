<?php

namespace App\Support\Money;

use App\Enums\Currency;
use InvalidArgumentException;

final class CurrencyMismatchException extends InvalidArgumentException
{
    public static function between(Currency $expected, Currency $actual): self
    {
        return new self("Expected an amount in {$expected->value}, got {$actual->value}.");
    }
}
