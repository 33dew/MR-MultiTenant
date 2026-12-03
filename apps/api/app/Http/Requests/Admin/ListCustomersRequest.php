<?php

namespace App\Http\Requests\Admin;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

final class ListCustomersRequest extends FormRequest
{
    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }

    public function search(): ?string
    {
        $search = $this->string('search')->trim()->toString();

        return $search === '' ? null : $search;
    }

    public function perPage(): int
    {
        return $this->filled('per_page') ? $this->integer('per_page') : 25;
    }
}
