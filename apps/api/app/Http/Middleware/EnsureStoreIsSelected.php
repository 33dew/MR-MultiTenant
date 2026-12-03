<?php

namespace App\Http\Middleware;

use App\Stores\CurrentStore;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final readonly class EnsureStoreIsSelected
{
    public function __construct(private CurrentStore $currentStore) {}

    /**
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        abort_unless(
            $this->currentStore->has(),
            Response::HTTP_BAD_REQUEST,
            __('errors.store_not_selected', ['header' => ResolveStoreFromHeader::HEADER]),
        );

        return $next($request);
    }
}
