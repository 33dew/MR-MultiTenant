<?php

namespace App\Http\Requests\Admin;

final class CreateCategoryRequest extends SaveCategoryRequest
{
    protected function creating(): bool
    {
        return true;
    }
}
