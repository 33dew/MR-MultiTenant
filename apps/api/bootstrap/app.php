<?php

use App\Exceptions\ConflictException;
use App\Http\Middleware\AuthenticateCustomerIfPresent;
use App\Http\Middleware\EnsureStoreIsSelected;
use App\Http\Middleware\ResolveStoreFromDomain;
use App\Http\Middleware\ResolveStoreFromHeader;
use App\Http\Middleware\UseAdminLocale;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Contracts\Auth\Middleware\AuthenticatesRequests;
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
        $middleware->trustProxies(
            at: ['127.0.0.1', '10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16'],
            headers: Request::HEADER_X_FORWARDED_FOR | Request::HEADER_X_FORWARDED_HOST | Request::HEADER_X_FORWARDED_PORT | Request::HEADER_X_FORWARDED_PROTO,
        );
        $middleware->prependToPriorityList(AuthenticatesRequests::class, UseAdminLocale::class);
        $middleware->prependToPriorityList(SubstituteBindings::class, ResolveStoreFromDomain::class);
        $middleware->prependToPriorityList(SubstituteBindings::class, ResolveStoreFromHeader::class);
        $middleware->prependToPriorityList(SubstituteBindings::class, EnsureStoreIsSelected::class);
        $middleware->prependToPriorityList(SubstituteBindings::class, AuthenticateCustomerIfPresent::class);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
        $exceptions->render(fn (AuthenticationException $exception, Request $request): ?JsonResponse => $request->is('api/*') || $request->expectsJson()
            ? new JsonResponse(['message' => __('errors.unauthenticated')], Response::HTTP_UNAUTHORIZED)
            : null);
        $exceptions->render(fn (ConflictException $exception): JsonResponse => new JsonResponse(
            ['message' => $exception->getMessage(), 'reason' => $exception->reason],
            Response::HTTP_CONFLICT,
        ));
    })->create();
