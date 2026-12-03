<?php

namespace App\Http\Requests\Account;

final class UpdateAddressRequest extends SaveAddressRequest
{
    protected function creating(): bool
    {
        return false;
    }
}
