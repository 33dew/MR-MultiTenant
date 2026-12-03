<?php

namespace App\Providers;

use App\OpenApi\StoreHeadersTransformer;
use App\Stores\CurrentStore;
use Dedoc\Scramble\Scramble;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->scoped(CurrentStore::class);
    }

    public function boot(): void
    {
        Model::shouldBeStrict(! $this->app->isProduction());

        Scramble::configure()->withOperationTransformers(StoreHeadersTransformer::class);
    }
}
