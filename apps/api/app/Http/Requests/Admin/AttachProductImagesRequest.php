<?php

namespace App\Http\Requests\Admin;

use App\Http\Requests\Concerns\ValidatesBodyOnly;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

final class AttachProductImagesRequest extends FormRequest
{
    use ValidatesBodyOnly;

    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(): array
    {
        return [
            'media_ids' => ['required', 'list', 'min:1', 'max:20'],
            'media_ids.*' => ['required', 'integer', 'distinct', 'exists:media,id'],
        ];
    }

    /** @return list<int> */
    public function mediaIds(): array
    {
        $ids = $this->validated('media_ids');

        return is_array($ids) ? array_values(array_map(fn (mixed $id): int => is_numeric($id) ? (int) $id : 0, $ids)) : [];
    }
}
