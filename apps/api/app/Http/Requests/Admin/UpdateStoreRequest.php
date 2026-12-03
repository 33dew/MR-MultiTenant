<?php

namespace App\Http\Requests\Admin;

final class UpdateStoreRequest extends SaveStoreRequest
{
    protected function creating(): bool
    {
        return false;
    }
}
