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
            $fail('errors.password.null_bytes')->translate();
        }

        if (strlen($value) > self::MAX_BYTES) {
            $fail('errors.password.too_long')->translate(['max' => (string) self::MAX_BYTES]);
        }
    }
}
