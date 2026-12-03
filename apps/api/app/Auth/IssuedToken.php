<?php

namespace App\Auth;

use Carbon\CarbonInterface;
use Illuminate\Contracts\Auth\Authenticatable;

/**
 * @template TUser of Authenticatable
 */
final readonly class IssuedToken
{
    /** @param  TUser  $user */
    public function __construct(
        public Authenticatable $user,
        public string $plainTextToken,
        public CarbonInterface $expiresAt,
    ) {}
}
