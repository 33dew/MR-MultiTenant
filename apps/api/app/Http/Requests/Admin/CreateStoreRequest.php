<?php

namespace App\Http\Requests\Admin;

final class CreateStoreRequest extends SaveStoreRequest
{
    protected function creating(): bool
    {
        return true;
    }
}
