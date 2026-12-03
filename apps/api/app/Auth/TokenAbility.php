<?php

namespace App\Auth;

use Laravel\Sanctum\Http\Middleware\CheckAbilities;

enum TokenAbility: string
{
    case Admin = 'admin';
    case Customer = 'customer';

    public function guard(): string
    {
        return $this->value;
    }

    /** @return list<string> */
    public function middleware(): array
    {
        return ["auth:{$this->guard()}", CheckAbilities::class.':'.$this->value];
    }

    public function lifetimeInMinutes(): int
    {
        $minutes = config("auth.token_lifetime.{$this->value}");

        return is_int($minutes) ? $minutes : 60;
    }
}
