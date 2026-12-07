<?php

namespace App\Media;

use App\Models\Media;
use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Support\Facades\Storage;
use Intervention\Image\Format;
use Intervention\Image\Interfaces\ImageInterface;
use RuntimeException;
use Throwable;

final readonly class MediaProcessor
{
    public function __construct(private ImageDecoder $decoder) {}

    /** @return list<int> */
    public static function targetWidths(int $sourceWidth): array
    {
        $configured = array_map(fn (mixed $width): int => is_numeric($width) ? (int) $width : 0, config()->array('shop.media.widths'));
        $widths = array_values(array_filter($configured, fn (int $width): bool => $width > 0 && $width < $sourceWidth));
        sort($widths);

        if ($sourceWidth <= max([0, ...$configured])) {
            $widths[] = $sourceWidth;
        }

        return $widths;
    }

    public function process(Media $media): void
    {
        $image = $this->decode($media);
        $width = $image->width();
        $height = $image->height();
        $disk = Storage::disk(Media::VARIANTS_DISK);
        $variants = [];

        try {
            foreach (array_reverse(self::targetWidths($width)) as $target) {
                array_unshift($variants, $this->storeVariant($disk, $media, $image, $target));
            }
        } catch (Throwable $exception) {
            $disk->delete(self::paths($variants));

            throw $exception;
        }

        $previous = self::paths($media->variants);
        $media->markReady($variants, $width, $height);
        $media->save();

        if (! Media::query()->whereKey($media->id)->exists()) {
            $disk->delete(self::paths($variants));

            return;
        }

        $stale = array_diff($previous, self::paths($variants));

        if ($stale !== []) {
            $disk->delete(array_values($stale));
        }
    }

    /**
     * @param  list<MediaVariant>  $variants
     * @return list<string>
     */
    public static function paths(array $variants): array
    {
        return array_map(fn (MediaVariant $variant): string => $variant->path, $variants);
    }

    private function decode(Media $media): ImageInterface
    {
        $disk = Storage::disk($media->disk);

        if (! $disk->exists($media->path)) {
            throw new RuntimeException("The media file [{$media->path}] does not exist.");
        }

        $path = $disk->path($media->path);
        $size = @getimagesize($path);

        if ($size === false || ImageDecoder::pixelBudget() < $size[0] * $size[1]) {
            throw new RuntimeException("The media file [{$media->path}] is not an image within the pixel budget.");
        }

        return $this->decoder->decodeFile($path);
    }

    private function storeVariant(Filesystem $disk, Media $media, ImageInterface $image, int $width): MediaVariant
    {
        $image->scaleDown(width: $width);
        $path = "{$media->directory()}/{$width}.webp";
        $encoded = $image->encodeUsingFormat(Format::WEBP, quality: config()->integer('shop.media.quality'));

        if (! $disk->put($path, $encoded->toString())) {
            throw new RuntimeException("The media variant [{$path}] could not be stored.");
        }

        return new MediaVariant($image->width(), $image->height(), $path);
    }
}
