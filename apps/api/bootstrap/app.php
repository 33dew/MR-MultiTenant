<?php

use App\Exceptions\ConflictException;
use App\Http\Middleware\EnsureStoreIsSelected;
use App\Http\Middleware\ResolveStoreFromDomain;
use App\Http\Middleware\ResolveStoreFromHeader;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Middleware\SubstituteBindings;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->prependToPriorityList(SubstituteBindings::class, ResolveStoreFromDomain::class);
        $middleware->prependToPriorityList(SubstituteBindings::class, ResolveStoreFromHeader::class);
        $middleware->prependToPriorityList(SubstituteBindings::class, EnsureStoreIsSelected::class);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
        $exceptions->render(fn (ConflictException $exception): JsonResponse => new JsonResponse(
            ['message' => $exception->getMessage()],
            Response::HTTP_CONFLICT,
        ));
    })->create();
