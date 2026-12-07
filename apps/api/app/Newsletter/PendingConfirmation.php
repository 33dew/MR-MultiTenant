<?php

namespace App\Newsletter;

use Carbon\CarbonImmutable;

final readonly class PendingConfirmation
{
    public function __construct(
        public string $token,
        public CarbonImmutable $expiresAt,
        public string $consentText,
    ) {}
}
