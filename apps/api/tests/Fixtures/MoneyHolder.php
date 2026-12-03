<?php

namespace Tests\Fixtures;

use App\Casts\MoneyCast;
use App\Support\Money\Money;
use Illuminate\Database\Eloquent\Model;

/**
 * @property ?Money $total
 * @property ?Money $shipping
 */
final class MoneyHolder extends Model
{
    protected $guarded = [];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'total' => MoneyCast::class,
            'shipping' => MoneyCast::class.':shipping_currency',
        ];
    }
}
