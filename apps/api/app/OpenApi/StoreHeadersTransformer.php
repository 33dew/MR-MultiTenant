<?php

namespace App\OpenApi;

use App\Http\Middleware\EnsureStoreIsSelected;
use App\Http\Middleware\ResolveStoreFromDomain;
use App\Http\Middleware\ResolveStoreFromHeader;
use App\Http\Middleware\ScopeToRouteStore;
use Dedoc\Scramble\Contracts\OperationTransformer;
use Dedoc\Scramble\Support\Generator\Operation;
use Dedoc\Scramble\Support\Generator\Parameter;
use Dedoc\Scramble\Support\Generator\Schema;
use Dedoc\Scramble\Support\Generator\Types\IntegerType;
use Dedoc\Scramble\Support\Generator\Types\StringType;
use Dedoc\Scramble\Support\Generator\Types\Type;
use Dedoc\Scramble\Support\RouteInfo;

final class StoreHeadersTransformer implements OperationTransformer
{
    public function handle(Operation $operation, RouteInfo $routeInfo): void
    {
        $middleware = $routeInfo->route->gatherMiddleware();

        if (in_array(ResolveStoreFromDomain::class, $middleware, true)) {
            $operation->addParameters([self::header(
                name: ResolveStoreFromDomain::HEADER,
                type: new StringType,
                required: true,
                description: 'Host of the storefront the request is made for.',
                example: 'multitenant.localhost',
            )]);
        }

        if (in_array(ResolveStoreFromHeader::class, $middleware, true) && ! in_array(ScopeToRouteStore::class, $middleware, true)) {
            $operation->addParameters([self::header(
                name: ResolveStoreFromHeader::HEADER,
                type: new IntegerType,
                required: $storeRequired = in_array(EnsureStoreIsSelected::class, $middleware, true),
                description: $storeRequired
                    ? 'Store the request is made for.'
                    : 'Limits the request to one store. Without it the request covers all stores.',
                example: 1,
            )]);
        }
    }

    private static function header(string $name, Type $type, bool $required, string $description, string|int $example): Parameter
    {
        $schema = Schema::fromType($type);
        assert($schema instanceof Schema);

        $parameter = Parameter::make($name, 'header');
        $parameter->schema = $schema;
        $parameter->required = $required;
        $parameter->description = $description;
        $parameter->example = $example;

        return $parameter;
    }
}
