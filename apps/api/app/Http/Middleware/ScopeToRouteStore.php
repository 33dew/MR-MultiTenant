<?php

namespace App\Http\Middleware;

use App\Models\Store;
use App\Stores\CurrentStore;
use Closure;
use Illuminate\Http\Request;
use LogicException;
use Symfony\Component\HttpFoundation\Response;

final readonly class ScopeToRouteStore
{
    public function __construct(private CurrentStore $currentStore) {}

    /**
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $store = $request->route('store');

        if (! $store instanceof Store) {
            throw new LogicException(self::class.' needs a bound {store} route parameter.');
        }

        return $this->currentStore->runAs($store, fn (): Response => $next($request));
    }
}
