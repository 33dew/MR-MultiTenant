<?php

namespace App\Catalogue\Actions;

use App\Models\Product;
use App\Models\ProductImage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Throwable;

final readonly class AddProductImage
{
    public function __invoke(Product $product, UploadedFile $file, ?string $alt): ProductImage
    {
        $path = $file->store("products/{$product->id}", ProductImage::DISK);

        if ($path === false) {
            throw new RuntimeException('The product image could not be stored.');
        }

        try {
            $lastPosition = ProductImage::query()->where('product_id', $product->id)->max('position');

            return $product->images()->create([
                'path' => $path,
                'alt' => $alt,
                'position' => is_numeric($lastPosition) ? (int) $lastPosition + 1 : 0,
            ]);
        } catch (Throwable $exception) {
            Storage::disk(ProductImage::DISK)->delete($path);

            throw $exception;
        }
    }
}
