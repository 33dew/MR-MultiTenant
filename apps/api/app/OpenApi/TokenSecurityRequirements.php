<?php

namespace App\OpenApi;

use App\Auth\TokenAbility;
use Dedoc\Scramble\Contracts\OperationTransformer;
use Dedoc\Scramble\Support\Generator\Operation;
use Dedoc\Scramble\Support\Generator\SecurityRequirement;
use Dedoc\Scramble\Support\RouteInfo;

final class TokenSecurityRequirements implements OperationTransformer
{
    public function handle(Operation $operation, RouteInfo $routeInfo): void
    {
        $middleware = $routeInfo->route->gatherMiddleware();

        foreach (TokenAbility::cases() as $ability) {
            if (in_array("auth:{$ability->guard()}", $middleware, true)) {
                $operation->addSecurity(new SecurityRequirement([TokenSecuritySchemes::nameFor($ability) => []]));
            }
        }
    }
}
