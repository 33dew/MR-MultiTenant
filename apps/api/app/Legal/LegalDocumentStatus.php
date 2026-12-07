<?php

namespace App\Legal;

use App\Enums\LegalDocumentType;
use App\Models\LegalDocument;

final readonly class LegalDocumentStatus
{
    /** @param  list<LegalDocument>  $versions */
    public function __construct(
        public LegalDocumentType $type,
        public ?LegalDocument $current,
        public ?LegalDocument $upcoming,
        public array $versions = [],
    ) {}

    public function latest(): ?LegalDocument
    {
        return $this->upcoming ?? $this->current;
    }
}
