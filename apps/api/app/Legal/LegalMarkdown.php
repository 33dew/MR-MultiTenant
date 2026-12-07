<?php

namespace App\Legal;

use Illuminate\Support\Str;

final class LegalMarkdown
{
    public static function toHtml(string $markdown): string
    {
        return trim(Str::markdown($markdown, [
            'html_input' => 'escape',
            'allow_unsafe_links' => false,
            'max_nesting_level' => 10,
            'max_delimiters_per_line' => 100,
        ]));
    }
}
