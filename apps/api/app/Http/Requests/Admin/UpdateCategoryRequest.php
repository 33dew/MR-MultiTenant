<?php

namespace App\Http\Requests\Admin;

final class UpdateCategoryRequest extends SaveCategoryRequest
{
    protected function creating(): bool
    {
        return false;
    }
}
