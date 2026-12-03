<?php

namespace App\Stores;

use LogicException;

final class StoreNotResolvedException extends LogicException
{
    public function __construct()
    {
        parent::__construct('No store has been resolved for the current request.');
    }
}
