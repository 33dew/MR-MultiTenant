<?php

namespace App\Enums;

enum ProductSort: string
{
    case Position = 'position';
    case Newest = 'newest';
    case PriceAscending = 'price';
    case PriceDescending = '-price';
    case Name = 'name';
}
