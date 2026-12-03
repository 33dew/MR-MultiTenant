<?php

namespace App\Http\Requests\Account;

use App\Http\Requests\Concerns\ValidatesBodyOnly;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

abstract class SaveAddressRequest extends FormRequest
{
    use ValidatesBodyOnly;

    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(): array
    {
        $presence = $this->creating() ? 'required' : 'sometimes';

        return [
            'full_name' => [$presence, 'string', 'max:255'],
            'street' => [$presence, 'string', 'max:255'],
            'city' => [$presence, 'string', 'max:100'],
            'postal_code' => [$presence, 'string', 'max:16'],
            'country_code' => ['sometimes', 'string', 'regex:/^[A-Z]{2}$/'],
            'is_default' => ['sometimes', 'boolean'],
        ];
    }

    /** @return array<string, string> */
    public function addressAttributes(): array
    {
        /** @var array<string, mixed> $validated */
        $validated = $this->validated();
        $attributes = array_intersect_key($validated, array_flip(['full_name', 'street', 'city', 'postal_code', 'country_code']));

        return array_map(fn (mixed $value): string => is_string($value) ? trim($value) : '', $attributes);
    }

    public function isDefault(): ?bool
    {
        $isDefault = $this->validated('is_default');

        return $isDefault === null ? null : filter_var($isDefault, FILTER_VALIDATE_BOOLEAN);
    }

    abstract protected function creating(): bool;
}
