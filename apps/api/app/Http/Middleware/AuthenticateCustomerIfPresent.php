<?php

namespace App\Http\Middleware;

use App\Auth\TokenAbility;
use App\Models\Customer;
use Closure;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Contracts\Auth\Factory as AuthFactory;
use Illuminate\Http\Request;
use Laravel\Sanctum\Exceptions\MissingAbilityException;
use Symfony\Component\HttpFoundation\Response;

final readonly class AuthenticateCustomerIfPresent
{
    public function __construct(private AuthFactory $auth) {}

    /**
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->headers->has('Authorization')) {
            return $next($request);
        }

        $guard = TokenAbility::Customer->guard();
        $customer = $this->auth->guard($guard)->user();

        if (! $customer instanceof Customer) {
            throw new AuthenticationException('Unauthenticated.', [$guard]);
        }

        if (! $customer->tokenCan(TokenAbility::Customer->value)) {
            throw new MissingAbilityException([TokenAbility::Customer->value]);
        }

        $this->auth->shouldUse($guard);

        return $next($request);
    }
}
