<?php

namespace App\Http\Requests\Admin;

use App\Http\Requests\Concerns\ValidatesBodyOnly;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

final class PublishLegalDocumentRequest extends FormRequest
{
    use ValidatesBodyOnly;

    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:160'],
            'body' => ['required', 'string', 'max:'.config()->integer('shop.legal.max_body_length')],
            'effective_from' => ['required', 'date_format:Y-m-d'],
            'version' => ['required', 'integer', 'min:0'],
        ];
    }

    public function title(): string
    {
        return trim($this->validatedString('title'));
    }

    public function body(): string
    {
        return str_replace("\r\n", "\n", trim($this->validatedString('body')));
    }

    public function effectiveFrom(): CarbonImmutable
    {
        return CarbonImmutable::createFromFormat('!Y-m-d', $this->validatedString('effective_from')) ?: CarbonImmutable::today();
    }

    /** @return int<0, max> */
    public function version(): int
    {
        return max(0, $this->validatedInteger('version'));
    }
}
