<?php

use App\Http\Middleware\ResolveStoreFromDomain;
use App\Http\Middleware\ResolveStoreFromHeader;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::middleware([ResolveStoreFromDomain::class])
        ->group(base_path('routes/api/storefront.php'));

    Route::prefix('admin')
        ->name('admin.')
        ->middleware([ResolveStoreFromHeader::class])
        ->group(base_path('routes/api/admin.php'));
});
