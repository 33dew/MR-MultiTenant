<?php

use App\Http\Controllers\Api\V1\Admin\AuthController;
use App\Http\Controllers\Api\V1\Admin\CategoryController;
use App\Http\Controllers\Api\V1\Admin\ProductController;
use App\Http\Controllers\Api\V1\Admin\ProductImageController;
use App\Http\Controllers\Api\V1\Admin\StoreController;
use App\Http\Middleware\EnsureStoreIsSelected;
use App\Http\RouteParameter;
use Illuminate\Support\Facades\Route;

Route::patterns([
    'store' => RouteParameter::ID,
    'product' => RouteParameter::ID,
    'image' => RouteParameter::ID,
    'category' => RouteParameter::ID,
]);

Route::get('me', [AuthController::class, 'me'])->name('me');

Route::apiResource('stores', StoreController::class);
Route::apiResource('products', ProductController::class);

Route::scopeBindings()->group(function (): void {
    Route::post('products/{product}/images', [ProductImageController::class, 'store'])->name('products.images.store');
    Route::delete('products/{product}/images/{image}', [ProductImageController::class, 'destroy'])->name('products.images.destroy');
});

Route::middleware([EnsureStoreIsSelected::class])->group(function (): void {
    Route::apiResource('categories', CategoryController::class);
});
