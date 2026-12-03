<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

final readonly class NotVioletColour implements ValidationRule
{
    private const float MIN_SATURATION = 0.12;

    private const int HUE_FROM = 236;

    private const int HUE_TO = 320;

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (is_string($value) && preg_match('/^#[0-9a-f]{6}$/i', $value) === 1 && self::isViolet($value)) {
            $fail('errors.colour.violet')->translate();
        }
    }

    public static function isViolet(string $hex): bool
    {
        [$red, $green, $blue] = array_map(
            fn (string $channel): float => hexdec($channel) / 255,
            str_split(substr($hex, 1), 2),
        );
        $max = max($red, $green, $blue);
        $min = min($red, $green, $blue);
        $delta = $max - $min;

        if ($delta == 0.0) {
            return false;
        }

        $saturation = $delta / (1 - abs($max + $min - 1));
        $sector = match ($max) {
            $red => fmod(($green - $blue) / $delta + 6, 6),
            $green => ($blue - $red) / $delta + 2,
            default => ($red - $green) / $delta + 4,
        };
        $hue = $sector * 60;

        return $saturation > self::MIN_SATURATION && $hue >= self::HUE_FROM && $hue <= self::HUE_TO;
    }
}
