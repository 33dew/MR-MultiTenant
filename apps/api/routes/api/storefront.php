<?php

use App\Auth\TokenAbility;
use App\Http\Controllers\Api\V1\Auth\CustomerAuthController;
use App\Http\Controllers\Api\V1\CategoryController;
use App\Http\Controllers\Api\V1\ProductController;
use App\Http\Controllers\Api\V1\StoreController;
use Illuminate\Support\Facades\Route;

Route::get('store', [StoreController::class, 'show'])->name('store.show');
Route::get('categories', [CategoryController::class, 'index'])->name('categories.index');
Route::get('products', [ProductController::class, 'index'])->name('products.index');
Route::get('products/{slug}', [ProductController::class, 'show'])->name('products.show');

Route::prefix('auth')->name('auth.')->middleware(['throttle:auth'])->group(function (): void {
    Route::post('register', [CustomerAuthController::class, 'register'])->middleware('throttle:registration')->name('register');
    Route::post('login', [CustomerAuthController::class, 'login'])->name('login');
});

Route::get('me', [CustomerAuthController::class, 'me'])
    ->middleware(TokenAbility::Customer->middleware())
    ->name('me');
