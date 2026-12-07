<?php

namespace App\Http\Requests\Concerns;

use Illuminate\Foundation\Http\FormRequest;

/**
 * @phpstan-require-extends FormRequest
 */
trait ValidatesBodyOnly
{
    /** @return array<array-key, mixed> */
    public function validationData(): array
    {
        return $this->getInputSource()->all();
    }

    protected function validatedBoolean(string $key): bool
    {
        return filter_var($this->validated($key, false), FILTER_VALIDATE_BOOLEAN);
    }

    protected function validatedInteger(string $key): int
    {
        $value = $this->validated($key);

        return is_numeric($value) ? (int) $value : 0;
    }

    protected function validatedString(string $key): string
    {
        $value = $this->validated($key);

        return is_string($value) ? $value : '';
    }
}
