<?php

namespace App\Casts;

use App\Enums\Currency;
use App\Support\Money\CurrencyMismatchException;
use App\Support\Money\Money;
use Illuminate\Contracts\Database\Eloquent\CastsAttributes;
use Illuminate\Database\Eloquent\Model;
use InvalidArgumentException;

/**
 * @implements CastsAttributes<Money, mixed>
 */
final class MoneyCast implements CastsAttributes
{
    public bool $withoutObjectCaching = true;

    public function __construct(private readonly string $currencyColumn = 'currency') {}

    /**
     * @param  array<string, mixed>  $attributes
     */
    public function get(Model $model, string $key, mixed $value, array $attributes): ?Money
    {
        if ($value === null) {
            return null;
        }

        if (! is_numeric($value)) {
            throw new InvalidArgumentException("The [{$key}] attribute must hold an amount in minor units.");
        }

        return Money::of((int) $value, $this->currencyFrom($attributes) ?? throw new InvalidArgumentException(
            "Cannot cast [{$key}] to Money without a value in [{$this->currencyColumn}].",
        ));
    }

    /**
     * @param  array<string, mixed>  $attributes
     * @return array<string, int|string|null>
     */
    public function set(Model $model, string $key, mixed $value, array $attributes): array
    {
        if ($value === null) {
            return [$key => null];
        }

        if (! $value instanceof Money) {
            throw new InvalidArgumentException("The [{$key}] attribute must be an instance of ".Money::class.'.');
        }

        $currency = $this->currencyFrom($attributes);

        if ($currency !== null && $currency !== $value->currency) {
            throw CurrencyMismatchException::between($currency, $value->currency);
        }

        return [
            $key => $value->amount,
            $this->currencyColumn => $value->currency->value,
        ];
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    private function currencyFrom(array $attributes): ?Currency
    {
        $currency = $attributes[$this->currencyColumn] ?? null;

        return match (true) {
            $currency instanceof Currency => $currency,
            is_string($currency) => Currency::from($currency),
            default => null,
        };
    }
}
