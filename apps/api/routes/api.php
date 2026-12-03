<?php

use App\Auth\TokenAbility;
use App\Http\Controllers\Api\V1\Admin\AuthController;
use App\Http\Controllers\Api\V1\Auth\CustomerAuthController;
use App\Http\Middleware\ResolveStoreFromDomain;
use App\Http\Middleware\ResolveStoreFromHeader;
use App\Http\Middleware\UseAdminLocale;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::middleware([ResolveStoreFromDomain::class])
        ->group(base_path('routes/api/storefront.php'));

    Route::post('auth/logout', [CustomerAuthController::class, 'logout'])
        ->middleware(TokenAbility::Customer->middleware())
        ->name('auth.logout');

    Route::prefix('admin')->name('admin.')->middleware([UseAdminLocale::class])->group(function (): void {
        Route::post('auth/login', [AuthController::class, 'login'])
            ->middleware(['throttle:auth'])
            ->name('auth.login');

        Route::middleware(TokenAbility::Admin->middleware())->group(function (): void {
            Route::post('auth/logout', [AuthController::class, 'logout'])->name('auth.logout');

            Route::middleware([ResolveStoreFromHeader::class])
                ->group(base_path('routes/api/admin.php'));
        });
    });
});
