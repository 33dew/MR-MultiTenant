<?php

namespace App\Http\Requests\Account;

final class CreateAddressRequest extends SaveAddressRequest
{
    protected function creating(): bool
    {
        return true;
    }
}
