<?php

namespace App\Providers;

use App\OpenApi\CheckoutRequestVariants;
use App\OpenApi\ConflictExceptionToResponse;
use App\OpenApi\MiddlewareResponsesTransformer;
use App\OpenApi\PageDataToSchema;
use App\OpenApi\StoreHeadersTransformer;
use App\OpenApi\TokenSecurityRequirements;
use App\OpenApi\TokenSecuritySchemes;
use App\Stores\CurrentStore;
use Dedoc\Scramble\Scramble;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->scoped(CurrentStore::class);
    }

    public function boot(): void
    {
        Model::shouldBeStrict(! $this->app->isProduction());

        Password::defaults(fn (): Password => $this->app->isProduction()
            ? Password::min(10)->letters()->mixedCase()->numbers()->uncompromised()
            : Password::min(8));

        RateLimiter::for('auth', fn (Request $request): Limit => Limit::perMinute(30)->by((string) $request->ip()));
        RateLimiter::for('checkout', fn (Request $request): Limit => Limit::perMinute(10)->by((string) $request->ip()));
        RateLimiter::for('registration', fn (Request $request): Limit => Limit::perHour(10)->by((string) $request->ip()));

        Scramble::registerExtension(ConflictExceptionToResponse::class);
        Scramble::registerExtension(PageDataToSchema::class);

        Scramble::configure()
            ->withOperationTransformers([StoreHeadersTransformer::class, TokenSecurityRequirements::class, MiddlewareResponsesTransformer::class])
            ->withDocumentTransformers([TokenSecuritySchemes::class, CheckoutRequestVariants::class]);
    }
}
