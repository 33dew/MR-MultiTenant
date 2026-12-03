<?php

namespace App\Carts;

enum LineProblem: string
{
    case Unavailable = 'unavailable';
    case InsufficientStock = 'insufficient_stock';
}
