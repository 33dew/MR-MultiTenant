<?php

namespace App\Enums;

enum PageBlockType: string
{
    case Hero = 'Hero';
    case CategoryTiles = 'CategoryTiles';
    case ProductGrid = 'ProductGrid';
    case Banner = 'Banner';
    case MadeToOrder = 'MadeToOrder';
    case UspBar = 'UspBar';
    case TextImage = 'TextImage';
    case LinkTiles = 'LinkTiles';
    case Gallery = 'Gallery';
    case Newsletter = 'Newsletter';
}
