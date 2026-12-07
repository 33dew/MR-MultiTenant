<?php

namespace App\Legal;

use App\Models\LegalDocument;

final readonly class LegalPage
{
    public function __construct(
        public LegalDocument $current,
        public ?LegalDocument $upcoming,
    ) {}
}
