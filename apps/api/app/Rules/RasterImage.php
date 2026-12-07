<?php

namespace App\Rules;

use App\Media\ImageDecoder;
use App\Media\JpegStructure;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Http\UploadedFile;
use Throwable;

final readonly class RasterImage implements ValidationRule
{
    private const array TYPES = [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP, IMAGETYPE_AVIF];

    public function __construct(
        private ImageDecoder $decoder,
        private int $maxDimension,
        private int $maxPixels,
    ) {}

    public static function fromConfig(): self
    {
        return new self(app(ImageDecoder::class), config()->integer('shop.media.max_dimension'), ImageDecoder::pixelBudget());
    }

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $info = $value instanceof UploadedFile && $value->isValid() ? @getimagesize($value->getRealPath()) : false;

        if ($info === false || ! in_array($info[2], self::TYPES, true) || $info[0] < 1 || $info[1] < 1) {
            $fail('errors.media.not_an_image')->translate();

            return;
        }

        if ($info[0] > $this->maxDimension || $info[1] > $this->maxDimension) {
            $fail('errors.media.too_large_dimensions')->translate(['max' => (string) $this->maxDimension]);

            return;
        }

        if ($this->maxPixels < $info[0] * $info[1]) {
            $fail('errors.media.too_many_pixels')->translate(['max' => (string) intdiv($this->maxPixels, 1_000_000)]);

            return;
        }

        if (! $this->decodes($value->getRealPath()) || ($info[2] === IMAGETYPE_JPEG && ! JpegStructure::isComplete((string) file_get_contents($value->getRealPath())))) {
            $fail('errors.media.damaged')->translate();
        }
    }

    private function decodes(string $path): bool
    {
        try {
            $this->decoder->decodeFile($path);

            return true;
        } catch (Throwable) {
            return false;
        }
    }
}
