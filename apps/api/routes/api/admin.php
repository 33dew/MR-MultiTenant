<?php

use App\Enums\LegalDocumentType;
use App\Http\Controllers\Api\V1\Admin\AuthController;
use App\Http\Controllers\Api\V1\Admin\CategoryController;
use App\Http\Controllers\Api\V1\Admin\CustomerController;
use App\Http\Controllers\Api\V1\Admin\DashboardController;
use App\Http\Controllers\Api\V1\Admin\LegalDocumentController;
use App\Http\Controllers\Api\V1\Admin\MediaController;
use App\Http\Controllers\Api\V1\Admin\NewsletterSubscriptionController;
use App\Http\Controllers\Api\V1\Admin\OrderController;
use App\Http\Controllers\Api\V1\Admin\PageController;
use App\Http\Controllers\Api\V1\Admin\ProductController;
use App\Http\Controllers\Api\V1\Admin\ProductImageController;
use App\Http\Controllers\Api\V1\Admin\StoreController;
use App\Http\Controllers\Api\V1\Admin\StoreSeoController;
use App\Http\Middleware\EnsureStoreIsSelected;
use App\Http\Middleware\ResolveStoreFromHeader;
use App\Http\Middleware\ScopeToRouteStore;
use App\Http\RouteParameter;
use Illuminate\Support\Facades\Route;

Route::patterns([
    'store' => RouteParameter::ID,
    'product' => RouteParameter::ID,
    'image' => RouteParameter::ID,
    'category' => RouteParameter::ID,
    'order' => RouteParameter::ID,
    'customer' => RouteParameter::ID,
    'media' => RouteParameter::ID,
    'slug' => RouteParameter::PAGE_SLUG,
    'type' => implode('|', array_column(LegalDocumentType::cases(), 'value')),
    'version' => RouteParameter::ID,
]);

Route::get('me', [AuthController::class, 'me'])->name('me');

Route::apiResource('stores', StoreController::class)->except('update');
Route::patch('stores/{store}', [StoreController::class, 'update'])->name('stores.update');

Route::apiResource('products', ProductController::class)->except('update');
Route::patch('products/{product}', [ProductController::class, 'update'])->name('products.update');

Route::prefix('stores/{store}/pages')
    ->name('stores.pages.')
    ->withoutMiddleware([ResolveStoreFromHeader::class])
    ->middleware([ScopeToRouteStore::class])
    ->group(function (): void {
        Route::get('/', [PageController::class, 'index'])->name('index');
        Route::get('{slug}', [PageController::class, 'show'])->name('show');
        Route::put('{slug}', [PageController::class, 'update'])->name('update');
        Route::delete('{slug}', [PageController::class, 'destroy'])->name('destroy');
        Route::post('{slug}/publish', [PageController::class, 'publish'])->name('publish');
        Route::delete('{slug}/publish', [PageController::class, 'unpublish'])->name('unpublish');
    });

Route::prefix('stores/{store}/legal')
    ->name('stores.legal.')
    ->withoutMiddleware([ResolveStoreFromHeader::class])
    ->middleware([ScopeToRouteStore::class])
    ->group(function (): void {
        Route::get('/', [LegalDocumentController::class, 'index'])->name('index');
        Route::get('{type}', [LegalDocumentController::class, 'show'])->name('show');
        Route::post('{type}', [LegalDocumentController::class, 'store'])->name('store');
        Route::get('{type}/versions/{version}', [LegalDocumentController::class, 'version'])->name('version');
    });

Route::post('legal/preview', [LegalDocumentController::class, 'preview'])->name('legal.preview');

Route::prefix('stores/{store}/newsletter')
    ->name('stores.newsletter.')
    ->withoutMiddleware([ResolveStoreFromHeader::class])
    ->middleware([ScopeToRouteStore::class])
    ->group(function (): void {
        Route::get('subscriptions', [NewsletterSubscriptionController::class, 'index'])->name('index');
        Route::get('subscriptions/export', [NewsletterSubscriptionController::class, 'export'])->name('export');
    });

Route::prefix('stores/{store}/seo')
    ->name('stores.seo.')
    ->withoutMiddleware([ResolveStoreFromHeader::class])
    ->middleware([ScopeToRouteStore::class])
    ->group(function (): void {
        Route::get('/', [StoreSeoController::class, 'show'])->name('show');
        Route::patch('/', [StoreSeoController::class, 'update'])->name('update');
    });

Route::get('dashboard', DashboardController::class)->name('dashboard');

Route::apiResource('orders', OrderController::class)->only(['index', 'show']);
Route::patch('orders/{order}/status', [OrderController::class, 'updateStatus'])->name('orders.status.update');

Route::apiResource('customers', CustomerController::class)->only(['index', 'show']);

Route::apiResource('media', MediaController::class)->except('update')->parameters(['media' => 'media']);
Route::patch('media/{media}', [MediaController::class, 'update'])->name('media.update');
Route::post('media/{media}/retry', [MediaController::class, 'retry'])->name('media.retry');

Route::scopeBindings()->group(function (): void {
    Route::post('products/{product}/images', [ProductImageController::class, 'store'])->name('products.images.store');
    Route::delete('products/{product}/images/{image}', [ProductImageController::class, 'destroy'])->name('products.images.destroy');
});

Route::middleware([EnsureStoreIsSelected::class])->group(function (): void {
    Route::apiResource('categories', CategoryController::class)->except('update');
    Route::patch('categories/{category}', [CategoryController::class, 'update'])->name('categories.update');
});
