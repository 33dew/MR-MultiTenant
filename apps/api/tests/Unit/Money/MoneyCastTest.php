<?php

use App\Enums\Currency;
use App\Support\Money\CurrencyMismatchException;
use App\Support\Money\Money;
use Tests\Fixtures\MoneyHolder;

it('reads minor units with the currency column', function () {
    $model = (new MoneyHolder)->setRawAttributes(['total' => 1999, 'currency' => 'EUR']);

    expect($model->total)->toEqual(Money::of(1999, Currency::EUR));
});

it('writes the amount and the currency', function () {
    $model = new MoneyHolder;
    $model->total = Money::of(500, Currency::PLN);

    expect($model->getAttributes())->toBe(['total' => 500, 'currency' => 'PLN']);
});

it('uses a custom currency column', function () {
    $model = new MoneyHolder;
    $model->shipping = Money::of(1200, Currency::USD);

    expect($model->getAttributes())->toBe(['shipping' => 1200, 'shipping_currency' => 'USD']);
});

it('handles null', function () {
    $model = new MoneyHolder;
    $model->total = null;

    expect($model->getAttributes())->toBe(['total' => null])
        ->and($model->total)->toBeNull();
});

it('rejects an amount in another currency than the model', function () {
    $model = (new MoneyHolder)->setRawAttributes(['currency' => 'PLN']);

    $model->total = Money::of(100, Currency::EUR);
})->throws(CurrencyMismatchException::class);

it('rejects a value that is not money', function () {
    (new MoneyHolder)->setAttribute('total', 100);
})->throws(InvalidArgumentException::class);

it('fails to read without a currency', function () {
    (new MoneyHolder)->setRawAttributes(['total' => 100])->getAttribute('total');
})->throws(InvalidArgumentException::class);

it('does not keep a stale value after the currency changes', function () {
    $model = (new MoneyHolder)->setRawAttributes(['total' => 100, 'currency' => 'PLN']);
    $model->getAttribute('total');
    $model->setAttribute('currency', 'EUR');

    expect($model->getAttributes())->toBe(['total' => 100, 'currency' => 'EUR'])
        ->and($model->total)->toEqual(Money::of(100, Currency::EUR));
});
