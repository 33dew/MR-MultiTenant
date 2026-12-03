<?php

namespace App\Http\Requests\Cart;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

final class OpenCartRequest extends FormRequest
{
    public const string IDEMPOTENCY_HEADER = 'Idempotency-Key';

    /** @return array<string, mixed> */
    public function validationData(): array
    {
        return ['idempotency_key' => $this->header(self::IDEMPOTENCY_HEADER)];
    }

    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(): array
    {
        return [
            /** @ignoreParam */
            'idempotency_key' => ['nullable', 'string', 'uuid'],
        ];
    }

    public function idempotencyKey(): ?string
    {
        $key = $this->validated('idempotency_key');

        return is_string($key) && $key !== '' ? $key : null;
    }
}
