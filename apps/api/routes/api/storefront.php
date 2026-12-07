<?php

use App\Auth\TokenAbility;
use App\Enums\LegalDocumentType;
use App\Http\Controllers\Api\V1\Account\AddressController;
use App\Http\Controllers\Api\V1\Account\OrderController;
use App\Http\Controllers\Api\V1\Auth\CustomerAuthController;
use App\Http\Controllers\Api\V1\CartController;
use App\Http\Controllers\Api\V1\CartItemController;
use App\Http\Controllers\Api\V1\CategoryController;
use App\Http\Controllers\Api\V1\CheckoutController;
use App\Http\Controllers\Api\V1\LegalDocumentController;
use App\Http\Controllers\Api\V1\MediaController;
use App\Http\Controllers\Api\V1\NewsletterController;
use App\Http\Controllers\Api\V1\PageController;
use App\Http\Controllers\Api\V1\ProductController;
use App\Http\Controllers\Api\V1\SitemapController;
use App\Http\Controllers\Api\V1\SlugRedirectController;
use App\Http\Controllers\Api\V1\StoreController;
use App\Http\Middleware\AuthenticateCustomerIfPresent;
use App\Http\RouteParameter;
use Illuminate\Support\Facades\Route;

Route::get('store', [StoreController::class, 'show'])->name('store.show');
Route::get('categories', [CategoryController::class, 'index'])->name('categories.index');
Route::get('products', [ProductController::class, 'index'])->name('products.index');
Route::get('products/{slug}', [ProductController::class, 'show'])->name('products.show');
Route::get('media', [MediaController::class, 'index'])->name('media.index');
Route::get('legal', [LegalDocumentController::class, 'index'])->name('legal.index');
Route::get('legal/{type}', [LegalDocumentController::class, 'show'])->whereIn('type', array_column(LegalDocumentType::cases(), 'value'))->name('legal.show');
Route::get('pages/{slug}', [PageController::class, 'show'])->where('slug', RouteParameter::PAGE_SLUG)->name('pages.show');
Route::get('sitemap', [SitemapController::class, 'show'])->name('sitemap');
Route::get('sitemap/products/{page}', [SitemapController::class, 'products'])->whereNumber('page')->name('sitemap.products');
Route::get('redirects/products/{slug}', [SlugRedirectController::class, 'product'])->name('redirects.products');
Route::get('redirects/categories/{slug}', [SlugRedirectController::class, 'category'])->name('redirects.categories');

Route::prefix('newsletter')->name('newsletter.')->group(function (): void {
    Route::post('subscriptions', [NewsletterController::class, 'subscribe'])->middleware('throttle:newsletter')->name('subscribe');
    Route::post('consent', [NewsletterController::class, 'consent'])->middleware('throttle:newsletter-tokens')->name('consent');
    Route::post('confirm', [NewsletterController::class, 'confirm'])->middleware('throttle:newsletter-tokens')->name('confirm');
    Route::post('unsubscribe', [NewsletterController::class, 'unsubscribe'])->middleware('throttle:newsletter-tokens')->name('unsubscribe');
});

Route::prefix('auth')->name('auth.')->middleware(['throttle:auth'])->group(function (): void {
    Route::post('register', [CustomerAuthController::class, 'register'])->middleware('throttle:registration')->name('register');
    Route::post('login', [CustomerAuthController::class, 'login'])->name('login');
});

Route::middleware([AuthenticateCustomerIfPresent::class])->group(function (): void {
    Route::post('carts', [CartController::class, 'store'])->name('carts.store');

    Route::prefix('carts/{cart}')->name('carts.')->whereUuid('cart')->group(function (): void {
        Route::get('/', [CartController::class, 'show'])->name('show');
        Route::post('items', [CartItemController::class, 'store'])->name('items.store');
        Route::patch('items/{product}', [CartItemController::class, 'update'])->where('product', RouteParameter::ID)->name('items.update');
        Route::delete('items/{product}', [CartItemController::class, 'destroy'])->where('product', RouteParameter::ID)->name('items.destroy');
    });

    Route::post('checkout', CheckoutController::class)->middleware('throttle:checkout')->name('checkout');
});

Route::middleware(TokenAbility::Customer->middleware())->group(function (): void {
    Route::get('me', [CustomerAuthController::class, 'me'])->name('me');

    Route::prefix('me')->name('me.')->group(function (): void {
        Route::get('addresses', [AddressController::class, 'index'])->name('addresses.index');
        Route::post('addresses', [AddressController::class, 'store'])->name('addresses.store');
        Route::patch('addresses/{address}', [AddressController::class, 'update'])->where('address', RouteParameter::ID)->name('addresses.update');
        Route::delete('addresses/{address}', [AddressController::class, 'destroy'])->where('address', RouteParameter::ID)->name('addresses.destroy');

        Route::get('orders', [OrderController::class, 'index'])->name('orders.index');
        Route::get('orders/{number}', [OrderController::class, 'show'])->where('number', '[A-Z0-9]{2,16}-[0-9]{4}-[0-9]{6,}')->name('orders.show');
    });
});
