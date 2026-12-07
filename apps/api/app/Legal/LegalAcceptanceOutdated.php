<?php

namespace App\Legal;

use App\Exceptions\ConflictException;

final class LegalAcceptanceOutdated extends ConflictException
{
    public static function make(): self
    {
        return new self(__('errors.legal.acceptance_outdated'), 'legal_acceptance_outdated');
    }
}
