<?php

namespace App\Http\Requests\Admin;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

final class ListMediaRequest extends FormRequest
{
    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string', 'max:100'],
            'ids' => ['nullable', 'array', 'max:100'],
            'ids.*' => ['integer', 'min:1'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }

    public function search(): ?string
    {
        $search = $this->string('search')->trim()->toString();

        return $search === '' ? null : $search;
    }

    /** @return list<int>|null */
    public function ids(): ?array
    {
        $ids = $this->validated('ids');

        return is_array($ids) ? array_values(array_map(fn (mixed $id): int => is_numeric($id) ? (int) $id : 0, $ids)) : null;
    }

    public function perPage(): int
    {
        return $this->filled('per_page') ? $this->integer('per_page') : 40;
    }
}
