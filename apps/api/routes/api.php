<?php

use App\Http\Controllers\Api\V1\StoreController;
use App\Http\Middleware\ResolveStoreFromDomain;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::middleware(ResolveStoreFromDomain::class)->group(function (): void {
        Route::get('store', [StoreController::class, 'show'])->name('store.show');
    });
});
