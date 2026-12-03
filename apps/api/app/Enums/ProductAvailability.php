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
}
