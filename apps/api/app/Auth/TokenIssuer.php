<?php

namespace App\Auth;

use App\Models\Customer;
use App\Models\Store;
use App\Models\User;

final readonly class TokenIssuer
{
    /**
     * @template TUser of User|Customer
     *
     * @param  TUser  $user
     * @return IssuedToken<TUser>
     */
    public function issue(User|Customer $user, TokenAbility $ability, string $name): IssuedToken
    {
        $expiresAt = now()->addMinutes($ability->lifetimeInMinutes());
        $token = $user->createToken($name, [$ability->value], $expiresAt);

        return new IssuedToken($user, $token->plainTextToken, $expiresAt);
    }

    public static function storefrontName(Store $store): string
    {
        return "storefront:{$store->slug}";
    }
}
