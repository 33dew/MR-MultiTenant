<?php

namespace App\Casts;

use App\Catalogue\JsonListItem;
use Illuminate\Contracts\Database\Eloquent\CastsAttributes;
use Illuminate\Database\Eloquent\Model;
use InvalidArgumentException;

/**
 * @template TItem of JsonListItem
 *
 * @implements CastsAttributes<list<TItem>, mixed>
 */
final readonly class JsonListCast implements CastsAttributes
{
    /** @param  class-string<TItem>  $itemClass */
    public function __construct(private string $itemClass) {}

    /**
     * @param  array<string, mixed>  $attributes
     * @return list<TItem>
     */
    public function get(Model $model, string $key, mixed $value, array $attributes): array
    {
        $items = is_string($value) ? json_decode($value, true, flags: JSON_THROW_ON_ERROR) : [];

        if (! is_array($items)) {
            return [];
        }

        $list = [];

        foreach ($items as $item) {
            $parsed = is_array($item) ? $this->itemClass::fromArray($item) : null;

            if ($parsed !== null) {
                $list[] = $parsed;
            }
        }

        return $list;
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    public function set(Model $model, string $key, mixed $value, array $attributes): string
    {
        if (! is_array($value)) {
            throw new InvalidArgumentException("The [{$key}] attribute must be a list.");
        }

        $items = array_map(function (mixed $item) use ($key): array {
            if ($item instanceof JsonListItem) {
                return $item->toArray();
            }

            $parsed = is_array($item) ? $this->itemClass::fromArray($item) : null;

            if ($parsed === null) {
                throw new InvalidArgumentException("The [{$key}] attribute holds an invalid item.");
            }

            return $parsed->toArray();
        }, array_values($value));

        return json_encode($items, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    }
}
