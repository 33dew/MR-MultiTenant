<?php

namespace App\Catalogue;

use App\Exceptions\ConflictException;

final class CategoryHasChildren extends ConflictException
{
    public function __construct()
    {
        parent::__construct(__('errors.category.has_children'), 'category_has_children');
    }
}
