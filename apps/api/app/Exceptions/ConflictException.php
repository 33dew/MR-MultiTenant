<?php

namespace App\Exceptions;

use RuntimeException;

abstract class ConflictException extends RuntimeException
{
    public function __construct(string $message, public readonly string $reason)
    {
        parent::__construct($message);
    }
}
