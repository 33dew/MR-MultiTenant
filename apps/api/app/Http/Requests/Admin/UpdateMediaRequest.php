<?php

namespace App\Http\Requests\Admin;

use App\Http\Requests\Concerns\ValidatesBodyOnly;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

final class UpdateMediaRequest extends FormRequest
{
    use ValidatesBodyOnly;

    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(): array
    {
        return [
            'alt' => ['sometimes', 'present', 'nullable', 'string', 'max:255'],
            'focal_point' => ['sometimes', 'nullable', 'array:x,y'],
            'focal_point.x' => ['required_with:focal_point', 'integer', 'between:0,100'],
            'focal_point.y' => ['required_with:focal_point', 'integer', 'between:0,100'],
        ];
    }

    /** @return array{alt?: string, focal_x?: int|null, focal_y?: int|null} */
    public function mediaAttributes(): array
    {
        $attributes = [];

        if ($this->has('alt')) {
            $attributes['alt'] = trim($this->validatedString('alt'));
        }

        if ($this->has('focal_point')) {
            $point = $this->validated('focal_point');
            $attributes['focal_x'] = is_array($point) && is_numeric($point['x'] ?? null) ? (int) $point['x'] : null;
            $attributes['focal_y'] = is_array($point) && is_numeric($point['y'] ?? null) ? (int) $point['y'] : null;
        }

        return $attributes;
    }
}
