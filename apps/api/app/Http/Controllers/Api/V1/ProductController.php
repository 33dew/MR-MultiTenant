<?php

namespace App\Http\Controllers\Api\V1;

use App\Catalogue\StorefrontCatalogue;
use App\Http\Controllers\Controller;
use App\Http\Requests\ListProductsRequest;
use App\Http\Resources\ProductFacetsResource;
use App\Http\Resources\ProductResource;
use App\Http\Resources\ProductSummaryResource;
use App\Stores\CurrentStore;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class ProductController extends Controller
{
    public function __construct(
        private readonly CurrentStore $currentStore,
        private readonly StorefrontCatalogue $catalogue,
    ) {}

    public function index(ListProductsRequest $request): AnonymousResourceCollection
    {
        $listing = $this->catalogue->listing($this->currentStore->require(), $request->filters());

        return ProductSummaryResource::collection($listing->products)
            ->additional(['meta' => ['facets' => new ProductFacetsResource($listing->facets)]]);
    }

    public function show(string $slug): ProductResource
    {
        return new ProductResource($this->catalogue->product($this->currentStore->require(), $slug));
    }
}
