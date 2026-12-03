<?php

namespace App\Support\Validation;

use Illuminate\Support\Facades\Lang;

final class ValidationMessage
{
    /** @param  array<string, int|string>  $replace */
    public static function for(string $rule, string $attribute, array $replace = []): string
    {
        $message = __("validation.{$rule}", ['attribute' => self::attribute($attribute), ...$replace]);

        return is_string($message) ? $message : $rule;
    }

    private static function attribute(string $attribute): string
    {
        $key = "validation.attributes.{$attribute}";
        $translated = Lang::has($key) ? __($key) : null;

        return is_string($translated) ? $translated : str_replace('_', ' ', $attribute);
    }
}
