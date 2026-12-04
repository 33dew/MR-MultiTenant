<?php

namespace App\Pages;

use App\Exceptions\ConflictException;

final class PageChanged extends ConflictException
{
    public static function sinceVersion(int $expected, int $actual): self
    {
        return new self(__('errors.page.changed', ['expected' => $expected, 'actual' => $actual]), 'page_changed');
    }
}
