<?php

namespace App\Http\Middleware;

use App\Models\Store;
use App\Stores\CurrentStore;
use Closure;
use Illuminate\Contracts\Foundation\Application;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

final readonly class ResolveStoreFromDomain
{
    public const string HEADER = 'X-Store-Domain';

    public function __construct(
        private CurrentStore $currentStore,
        private Application $app,
    ) {}

    /**
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $host = $request->header(self::HEADER);

        $store = is_string($host) && $host !== ''
            ? Store::query()->active()->forHost($host)->first()
            : null;

        abort_if($store === null, Response::HTTP_NOT_FOUND, 'Store not found.');

        $this->currentStore->set($store);
        $this->app->setLocale(Str::before($store->locale, '-'));

        return $next($request);
    }
}
