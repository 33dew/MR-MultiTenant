<?php

namespace App\Catalogue\Actions;

use App\Models\ProductImage;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

final readonly class DeleteProductImage
{
    public function __invoke(ProductImage $image): void
    {
        if (! Storage::disk(ProductImage::DISK)->delete($image->path)) {
            throw new RuntimeException("The file [{$image->path}] could not be deleted.");
        }

        $image->delete();
    }
}
