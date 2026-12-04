<?php

namespace App\Http\Requests\Admin;

use App\Http\Requests\Concerns\ValidatesBodyOnly;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

final class PublishPageRequest extends FormRequest
{
    use ValidatesBodyOnly;

    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(): array
    {
        return [
            'version' => ['required', 'integer', 'min:1'],
        ];
    }

    /** @return int<1, max> */
    public function version(): int
    {
        return max(1, $this->validatedInteger('version'));
    }
}
