<?php

namespace App\Http\Controllers\Api\V1;

use App\Catalogue\StorefrontCatalogue;
use App\Http\Controllers\Controller;
use App\Http\Resources\CategoryResource;
use App\Stores\CurrentStore;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class CategoryController extends Controller
{
    public function index(CurrentStore $currentStore, StorefrontCatalogue $catalogue): AnonymousResourceCollection
    {
        return CategoryResource::collection($catalogue->categoryTree($currentStore->require()));
    }
}
