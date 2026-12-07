<?php

namespace App\Legal;

use Carbon\CarbonImmutable;

final readonly class LegalCalendar
{
    public function today(): CarbonImmutable
    {
        $timezone = config('shop.legal.timezone');

        return CarbonImmutable::now(is_string($timezone) ? $timezone : 'Europe/Warsaw')->startOfDay();
    }
}
