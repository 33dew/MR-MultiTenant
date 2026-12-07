<?php

namespace App\Http\Requests\Newsletter;

use App\Http\Requests\Concerns\ValidatesBodyOnly;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

final class SubscribeNewsletterRequest extends FormRequest
{
    use ValidatesBodyOnly;

    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'email:rfc', 'max:255'],
            'consent' => ['accepted'],
            'website' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function email(): string
    {
        return $this->validatedString('email');
    }

    public function isBot(): bool
    {
        return trim($this->validatedString('website')) !== '';
    }

    protected function prepareForValidation(): void
    {
        $email = $this->getInputSource()->get('email');

        if (is_string($email)) {
            $this->getInputSource()->set('email', mb_strtolower(trim($email)));
        }
    }
}
