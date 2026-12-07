<?php

namespace App\Http\Requests\Auth;

use App\Http\Requests\Concerns\ValidatesBodyOnly;
use App\Rules\BcryptCompatiblePassword;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

final class RegisterCustomerRequest extends FormRequest
{
    use ValidatesBodyOnly;

    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'email:rfc', 'max:255', Rule::unique('customers', 'email')],
            'password' => ['required', 'string', 'confirmed', new BcryptCompatiblePassword, Password::defaults()],
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:32', 'regex:/^\+?[0-9 ()-]{6,32}$/'],
            'newsletter_consent' => ['sometimes', 'boolean'],
        ];
    }

    /** @return array{email: string, first_name: string, last_name: string, phone: string|null} */
    public function profile(): array
    {
        $phone = trim($this->validatedString('phone'));

        return [
            'email' => $this->validatedString('email'),
            'first_name' => trim($this->validatedString('first_name')),
            'last_name' => trim($this->validatedString('last_name')),
            'phone' => $phone === '' ? null : $phone,
        ];
    }

    public function password(): string
    {
        return $this->validatedString('password');
    }

    public function newsletterConsent(): bool
    {
        return $this->validatedBoolean('newsletter_consent');
    }

    protected function prepareForValidation(): void
    {
        $email = $this->getInputSource()->get('email');

        if (is_string($email)) {
            $this->getInputSource()->set('email', mb_strtolower(trim($email)));
        }
    }
}
