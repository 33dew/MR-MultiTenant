<?php

namespace App\Media;

use Intervention\Image\Interfaces\ImageInterface;
use Intervention\Image\Interfaces\ImageManagerInterface;

final readonly class ImageDecoder
{
    public function __construct(private ImageManagerInterface $images) {}

    public function decodeFile(string $path): ImageInterface
    {
        $previous = ini_set('gd.jpeg_ignore_warning', '0');

        try {
            return $this->images->decodePath($path);
        } finally {
            if ($previous !== false) {
                ini_set('gd.jpeg_ignore_warning', $previous);
            }
        }
    }

    public static function pixelBudget(): int
    {
        return config()->integer('shop.media.max_pixels');
    }
}
