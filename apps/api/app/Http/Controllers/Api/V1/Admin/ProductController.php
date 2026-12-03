<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Catalogue\Actions\SaveProduct;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CreateProductRequest;
use App\Http\Requests\Admin\ListProductsRequest;
use App\Http\Requests\Admin\UpdateProductRequest;
use App\Http\Resources\Admin\ProductResource;
use App\Models\Product;
use App\Models\Scopes\StoreScope;
use App\Stores\CurrentStore;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

final class ProductController extends Controller
{
    public function index(ListProductsRequest $request, CurrentStore $currentStore): AnonymousResourceCollection
    {
        $query = Product::query();
        $store = $currentStore->get();
        $search = $request->search();
        $status = $request->status();

        if ($store !== null) {
            $query->assignedTo($store);
        }

        if ($search !== null) {
            $query->search($search);
        }

        if ($status !== null) {
            $query->where('status', $status);
        }

        $products = $query
            ->with(['stores', 'images' => fn (HasMany $images) => $images->limit(1)])
            ->latest()
            ->orderByDesc('id')
            ->paginate($request->perPage())
            ->withQueryString();

        return ProductResource::collection($products);
    }

    public function store(CreateProductRequest $request, SaveProduct $saveProduct): JsonResponse
    {
        $product = $saveProduct(new Product, $request->productAttributes(), $request->stores() ?? [], $request->categoryIds() ?? []);

        return (new ProductResource($this->loadDetails($product)))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function show(Product $product): ProductResource
    {
        return new ProductResource($this->loadDetails($product));
    }

    public function update(UpdateProductRequest $request, Product $product, SaveProduct $saveProduct): ProductResource
    {
        $product = $saveProduct($product, $request->productAttributes(), $request->stores(), $request->categoryIds());

        return new ProductResource($this->loadDetails($product));
    }

    public function destroy(Product $product): Response
    {
        $product->delete();

        return response()->noContent();
    }

    private function loadDetails(Product $product): Product
    {
        return $product->load([
            'stores',
            'images',
            'categories' => fn (BelongsToMany $categories) => $categories->withoutGlobalScope(StoreScope::class)->ordered(),
        ]);
    }
}
