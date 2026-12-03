<?php

namespace App\Http\Requests\Admin;

final class CreateProductRequest extends SaveProductRequest
{
    protected function creating(): bool
    {
        return true;
    }
}
