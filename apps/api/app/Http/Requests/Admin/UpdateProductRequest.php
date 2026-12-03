<?php

namespace App\Http\Requests\Admin;

final class UpdateProductRequest extends SaveProductRequest
{
    protected function creating(): bool
    {
        return false;
    }
}
