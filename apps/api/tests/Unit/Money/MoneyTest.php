<?php

use App\Enums\Currency;
use App\Support\Money\CurrencyMismatchException;
use App\Support\Money\Money;

it('adds, subtracts and multiplies amounts in minor units', function () {
    $price = Money::of(1999, Currency::PLN);

    expect($price->add(Money::of(1, Currency::PLN))->amount)->toBe(2000)
        ->and($price->subtract(Money::of(2000, Currency::PLN))->amount)->toBe(-1)
        ->and($price->multiply(3)->amount)->toBe(5997)
        ->and($price->multiply(3)->currency)->toBe(Currency::PLN);
});

it('is immutable', function () {
    $price = Money::of(100, Currency::PLN);
    $price->add(Money::of(50, Currency::PLN));

    expect($price->amount)->toBe(100);
});

it('refuses to combine different currencies', function () {
    Money::of(100, Currency::PLN)->add(Money::of(100, Currency::EUR));
})->throws(CurrencyMismatchException::class);

it('compares by amount and currency', function () {
    $price = Money::of(100, Currency::PLN);

    expect($price->equals(Money::of(100, Currency::PLN)))->toBeTrue()
        ->and($price->equals(Money::of(100, Currency::EUR)))->toBeFalse()
        ->and($price->equals(Money::of(101, Currency::PLN)))->toBeFalse()
        ->and(Money::zero(Currency::PLN)->isZero())->toBeTrue()
        ->and(Money::of(-1, Currency::PLN)->isNegative())->toBeTrue();
});

it('serializes to amount and currency', function () {
    expect(json_encode(Money::of(1999, Currency::PLN)))->toBe('{"amount":1999,"currency":"PLN"}');
});
