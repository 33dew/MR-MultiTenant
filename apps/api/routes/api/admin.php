<?php

use App\Http\Controllers\Api\V1\Admin\AuthController;
use App\Http\Controllers\Api\V1\Admin\CategoryController;
use App\Http\Controllers\Api\V1\Admin\CustomerController;
use App\Http\Controllers\Api\V1\Admin\DashboardController;
use App\Http\Controllers\Api\V1\Admin\OrderController;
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
    'order' => RouteParameter::ID,
    'customer' => RouteParameter::ID,
]);

Route::get('me', [AuthController::class, 'me'])->name('me');

Route::apiResource('stores', StoreController::class)->except('update');
Route::match(['PATCH', 'PUT'], 'stores/{store}', [StoreController::class, 'update'])->name('stores.update');

Route::apiResource('products', ProductController::class)->except('update');
Route::match(['PATCH', 'PUT'], 'products/{product}', [ProductController::class, 'update'])->name('products.update');

Route::get('dashboard', DashboardController::class)->name('dashboard');

Route::apiResource('orders', OrderController::class)->only(['index', 'show']);
Route::patch('orders/{order}/status', [OrderController::class, 'updateStatus'])->name('orders.status.update');

Route::apiResource('customers', CustomerController::class)->only(['index', 'show']);

Route::scopeBindings()->group(function (): void {
    Route::post('products/{product}/images', [ProductImageController::class, 'store'])->name('products.images.store');
    Route::delete('products/{product}/images/{image}', [ProductImageController::class, 'destroy'])->name('products.images.destroy');
});

Route::middleware([EnsureStoreIsSelected::class])->group(function (): void {
    Route::apiResource('categories', CategoryController::class)->except('update');
    Route::match(['PATCH', 'PUT'], 'categories/{category}', [CategoryController::class, 'update'])->name('categories.update');
});
