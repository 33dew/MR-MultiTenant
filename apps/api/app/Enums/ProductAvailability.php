<?php

namespace App\Enums;

enum ProductAvailability: string
{
    case InStock = 'in_stock';
    case OutOfStock = 'out_of_stock';
    case MadeToOrder = 'made_to_order';

    public static function forStock(?int $quantity): self
    {
        return match (true) {
            $quantity === null => self::MadeToOrder,
            $quantity > 0 => self::InStock,
            default => self::OutOfStock,
        };
    }

    /**
     * @param  literal-string  $stockColumn
     * @return literal-string
     */
    public static function sqlExpression(string $stockColumn): string
    {
        return "CASE WHEN {$stockColumn} IS NULL THEN '".self::MadeToOrder->value."'"
            ." WHEN {$stockColumn} > 0 THEN '".self::InStock->value."'"
            ." ELSE '".self::OutOfStock->value."' END";
    }
}
