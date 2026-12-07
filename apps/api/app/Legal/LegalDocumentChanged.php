<?php

namespace App\Legal;

use App\Exceptions\ConflictException;

final class LegalDocumentChanged extends ConflictException
{
    public static function sinceVersion(int $expected, int $actual): self
    {
        return new self(__('errors.legal.changed', ['expected' => $expected, 'actual' => $actual]), 'legal_document_changed');
    }
}
