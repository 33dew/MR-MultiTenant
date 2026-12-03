<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

final readonly class BcryptCompatiblePassword implements ValidationRule
{
    public const int MAX_BYTES = 72;

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value)) {
            return;
        }

        if (str_contains($value, "\0")) {
            $fail('The :attribute must not contain null bytes.');
        }

        if (strlen($value) > self::MAX_BYTES) {
            $fail('The :attribute must not be longer than '.self::MAX_BYTES.' bytes.');
        }
    }
}
