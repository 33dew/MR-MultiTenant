<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

final class ListPublishedMediaRequest extends FormRequest
{
    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(): array
    {
        return [
            'ids' => ['required', 'array', 'min:1', 'max:100'],
            'ids.*' => ['integer', 'min:1'],
        ];
    }

    /** @return list<int> */
    public function ids(): array
    {
        $ids = $this->validated('ids');

        return is_array($ids) ? array_values(array_unique(array_map(fn (mixed $id): int => is_numeric($id) ? (int) $id : 0, $ids))) : [];
    }
}
