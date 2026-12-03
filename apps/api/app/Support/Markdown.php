<?php

namespace App\Support;

final class Markdown
{
    private const string SPECIAL_CHARACTERS = '\\`*_{}[]()#+-.!|~';

    public static function escape(string $text): string
    {
        $escaped = addcslashes(preg_replace('/\s+/u', ' ', $text) ?? $text, self::SPECIAL_CHARACTERS);

        return trim($escaped);
    }
}
