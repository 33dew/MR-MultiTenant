<?php

namespace App\Catalogue;

use App\Exceptions\ConflictException;

final class CategoryHasChildren extends ConflictException
{
    public function __construct()
    {
        parent::__construct('The category has subcategories. Move or delete them first.');
    }
}
