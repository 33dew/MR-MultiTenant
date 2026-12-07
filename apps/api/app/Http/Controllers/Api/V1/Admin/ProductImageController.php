<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Catalogue\Actions\AttachProductImages;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AttachProductImagesRequest;
use App\Http\Resources\ProductImageResource;
use App\Models\Product;
use App\Models\ProductImage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;

final class ProductImageController extends Controller
{
    public function store(AttachProductImagesRequest $request, Product $product, AttachProductImages $attach): JsonResponse
    {
        return ProductImageResource::collection($attach($product, $request->mediaIds()))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function destroy(Product $product, ProductImage $image): Response
    {
        $image->delete();

        return response()->noContent();
    }
}
