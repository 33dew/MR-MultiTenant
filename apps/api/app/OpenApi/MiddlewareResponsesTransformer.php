<?php

namespace App\OpenApi;

use App\Http\Middleware\AuthenticateCustomerIfPresent;
use App\Http\Middleware\EnsureStoreIsSelected;
use Dedoc\Scramble\Contracts\OperationTransformer;
use Dedoc\Scramble\Support\Generator\Operation;
use Dedoc\Scramble\Support\Generator\Reference;
use Dedoc\Scramble\Support\Generator\Response;
use Dedoc\Scramble\Support\Generator\Schema;
use Dedoc\Scramble\Support\Generator\Types\ObjectType;
use Dedoc\Scramble\Support\Generator\Types\StringType;
use Dedoc\Scramble\Support\RouteInfo;

final class MiddlewareResponsesTransformer implements OperationTransformer
{
    public function handle(Operation $operation, RouteInfo $routeInfo): void
    {
        $middleware = $routeInfo->route->gatherMiddleware();

        if (in_array(EnsureStoreIsSelected::class, $middleware, true)) {
            $this->add($operation, 400, 'No store selected with the X-Store-Id header');
        }

        if (in_array(AuthenticateCustomerIfPresent::class, $middleware, true)) {
            $this->add($operation, 401, 'The Authorization header does not carry a valid customer token');
            $this->add($operation, 403, 'The token is not a customer token');
        }
    }

    private function add(Operation $operation, int $status, string $description): void
    {
        foreach ($operation->responses ?? [] as $response) {
            $resolved = $response instanceof Reference ? $response->resolve() : $response;

            if ($resolved instanceof Response && (int) $resolved->code === $status) {
                return;
            }
        }

        $body = new ObjectType;
        $body->addProperty('message', (new StringType)->setDescription('Error overview.'));
        $body->setRequired(['message']);

        $schema = Schema::fromType($body);
        assert($schema instanceof Schema);

        $operation->addResponse(Response::make($status)->setDescription($description)->setContent('application/json', $schema));
    }
}
