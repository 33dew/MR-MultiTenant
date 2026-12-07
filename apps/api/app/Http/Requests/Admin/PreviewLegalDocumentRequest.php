<?php

namespace App\Http\Requests\Admin;

use App\Http\Requests\Concerns\ValidatesBodyOnly;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

final class PreviewLegalDocumentRequest extends FormRequest
{
    use ValidatesBodyOnly;

    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(): array
    {
        return [
            'body' => ['present', 'nullable', 'string', 'max:'.config()->integer('shop.legal.max_body_length')],
        ];
    }

    public function body(): string
    {
        return $this->validatedString('body');
    }
}
