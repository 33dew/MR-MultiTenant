<?php

namespace App\Http\Middleware;

use App\Models\Store;
use App\Stores\CurrentStore;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final readonly class ResolveStoreFromHeader
{
    public const string HEADER = 'X-Store-Id';

    public function __construct(private CurrentStore $currentStore) {}

    /**
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->headers->has(self::HEADER)) {
            $this->currentStore->allowAllStores();

            return $next($request);
        }

        $storeId = filter_var($request->header(self::HEADER), FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);

        $store = is_int($storeId) ? Store::query()->find($storeId) : null;

        abort_if($store === null, Response::HTTP_NOT_FOUND, 'Store not found.');

        $this->currentStore->set($store);

        return $next($request);
    }
}
