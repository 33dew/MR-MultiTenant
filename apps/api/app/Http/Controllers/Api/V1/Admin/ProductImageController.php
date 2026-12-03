<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Catalogue\Actions\AddProductImage;
use App\Catalogue\Actions\DeleteProductImage;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UploadProductImageRequest;
use App\Http\Resources\ProductImageResource;
use App\Models\Product;
use App\Models\ProductImage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;

final class ProductImageController extends Controller
{
    public function store(UploadProductImageRequest $request, Product $product, AddProductImage $addImage): JsonResponse
    {
        return (new ProductImageResource($addImage($product, $request->imageFile(), $request->alt())))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function destroy(Product $product, ProductImage $image, DeleteProductImage $deleteImage): Response
    {
        $deleteImage($image);

        return response()->noContent();
    }
}
