<?php

namespace Database\Factories;

use App\Enums\MediaStatus;
use App\Media\MediaVariant;
use App\Models\Media;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Media> */
class MediaFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        $directory = 'media/'.Str::uuid7()->toString();

        return [
            'disk' => Media::ORIGINALS_DISK,
            'path' => "{$directory}/original.jpg",
            'original_name' => fake()->word().'.jpg',
            'mime_type' => 'image/jpeg',
            'size' => fake()->numberBetween(10_000, 900_000),
            'width' => 1200,
            'height' => 800,
            'alt' => fake()->sentence(3),
            'status' => MediaStatus::Ready,
        ];
    }

    public function configure(): static
    {
        return $this->afterMaking(function (Media $media): void {
            if ($media->status !== MediaStatus::Ready || $media->variants !== []) {
                return;
            }

            $width = $media->width ?? 1200;
            $height = $media->height ?? 800;
            $variants = [];

            foreach ([400, 800] as $variantWidth) {
                $variants[] = new MediaVariant($variantWidth, (int) round($height * $variantWidth / $width), "{$media->directory()}/{$variantWidth}.webp");
            }

            $media->markReady($variants, $width, $height);
        });
    }

    public function processing(): static
    {
        return $this->state(['status' => MediaStatus::Processing]);
    }

    public function failed(): static
    {
        return $this->state(['status' => MediaStatus::Failed]);
    }
}
