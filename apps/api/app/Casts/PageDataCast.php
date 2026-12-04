<?php

namespace App\Casts;

use App\Pages\PageData;
use Illuminate\Contracts\Database\Eloquent\CastsAttributes;
use Illuminate\Database\Eloquent\Model;
use InvalidArgumentException;

/**
 * @implements CastsAttributes<PageData|null, mixed>
 */
final class PageDataCast implements CastsAttributes
{
    public bool $withoutObjectCaching = true;

    /**
     * @param  array<string, mixed>  $attributes
     */
    public function get(Model $model, string $key, mixed $value, array $attributes): ?PageData
    {
        if ($value === null) {
            return null;
        }

        if (! is_string($value)) {
            throw new InvalidArgumentException("The [{$key}] attribute must hold Puck JSON.");
        }

        return PageData::fromJson($value);
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    public function set(Model $model, string $key, mixed $value, array $attributes): ?string
    {
        if ($value === null) {
            return null;
        }

        if (! $value instanceof PageData) {
            throw new InvalidArgumentException("The [{$key}] attribute must be an instance of ".PageData::class.'.');
        }

        return $value->toJson();
    }
}
