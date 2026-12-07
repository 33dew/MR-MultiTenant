<?php

namespace Database\Seeders\Support;

use App\Media\MediaProcessor;
use App\Models\Media;
use Illuminate\Support\Facades\Storage;
use Intervention\Image\Format;
use Intervention\Image\Geometry\Factories\CircleFactory;
use Intervention\Image\Geometry\Factories\LineFactory;
use Intervention\Image\Geometry\Factories\RectangleFactory;
use Intervention\Image\Interfaces\ImageManagerInterface;

final readonly class PlaceholderMedia
{
    private const string BACKGROUND = '#eaeae6';

    private const string LINE = '#dddcd6';

    private const string INK = '#18181a';

    public function __construct(
        private ImageManagerInterface $images,
        private MediaProcessor $processor,
    ) {}

    public function create(string $key, string $name, string $alt, string $accent, int $width, int $height, int $shape = 0): Media
    {
        $path = "media/seed/{$key}/original.png";
        $media = Media::query()->firstOrNew(['path' => $path]);
        $binary = $this->draw($width, $height, $accent, $shape);

        Storage::disk(Media::ORIGINALS_DISK)->put($path, $binary);

        $media->fill([
            'disk' => Media::ORIGINALS_DISK,
            'original_name' => $name,
            'mime_type' => 'image/png',
            'size' => strlen($binary),
            'width' => $width,
            'height' => $height,
            'alt' => $alt,
        ])->save();

        $this->processor->process($media);

        return $media;
    }

    private function draw(int $width, int $height, string $accent, int $shape): string
    {
        $image = $this->images->createImage($width, $height)->fill(self::BACKGROUND);
        $step = max(6, intdiv($height, 60));

        for ($y = $step; $y < $height; $y += $step) {
            $image->drawLine(fn (LineFactory $line) => $line->from(0, $y)->to($width, $y)->color(self::LINE)->width(1));
        }

        $size = intdiv(min($width, $height) * 9, 20);
        $centerX = intdiv($width, 2);
        $centerY = intdiv($height * 9, 20);

        match ($shape % 3) {
            0 => $image->drawCircle(fn (CircleFactory $circle) => $circle->at($centerX, $centerY)->radius(intdiv($size, 2))->background($accent)),
            1 => $image->drawRectangle(fn (RectangleFactory $rectangle) => $rectangle->at($centerX - intdiv($size, 2), $centerY - intdiv($size, 2))->size($size, $size)->background($accent)),
            default => $image->drawRectangle(fn (RectangleFactory $rectangle) => $rectangle->at($centerX - $size, $centerY - intdiv($size, 4))->size($size * 2, intdiv($size, 2))->background($accent)),
        };

        $image->drawRectangle(fn (RectangleFactory $rectangle) => $rectangle->at(0, $height - $step * 3)->size($width, $step * 3)->background(self::INK));

        return $image->encodeUsingFormat(Format::PNG)->toString();
    }
}
