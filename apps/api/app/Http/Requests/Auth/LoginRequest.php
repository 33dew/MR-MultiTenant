<?php

namespace App\Http\Requests\Auth;

use App\Http\Requests\Concerns\ValidatesBodyOnly;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

final class LoginRequest extends FormRequest
{
    use ValidatesBodyOnly;

    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'email', 'max:255'],
            'password' => ['required', 'string', 'max:255'],
        ];
    }

    public function email(): string
    {
        return $this->validatedString('email');
    }

    public function password(): string
    {
        return $this->validatedString('password');
    }
}
