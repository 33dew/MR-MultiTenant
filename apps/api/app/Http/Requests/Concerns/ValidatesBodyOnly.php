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

    protected function validatedString(string $key): string
    {
        $value = $this->validated($key);

        return is_string($value) ? $value : '';
    }
}
