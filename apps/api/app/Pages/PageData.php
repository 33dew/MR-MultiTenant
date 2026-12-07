<?php

namespace App\Pages;

use JsonSerializable;
use stdClass;

/**
 * @phpstan-type Block array{type: string, props: array<string, mixed>}
 */
final readonly class PageData implements JsonSerializable
{
    /**
     * @param  list<Block>  $content
     * @param  array<string, mixed>  $rootProps
     */
    public function __construct(
        public array $content = [],
        public array $rootProps = [],
    ) {}

    public static function fromDecoded(mixed $data): self
    {
        $data = self::fields($data);
        $root = self::fields($data['root'] ?? null);
        $content = [];

        foreach (is_array($data['content'] ?? null) ? $data['content'] : [] as $block) {
            $block = self::fields($block);

            if (is_string($block['type'] ?? null)) {
                $content[] = ['type' => $block['type'], 'props' => self::props($block['props'] ?? null)];
            }
        }

        return new self($content, self::props($root['props'] ?? null));
    }

    public static function fromJson(string $json): self
    {
        return self::fromDecoded(json_decode($json, false, flags: JSON_THROW_ON_ERROR));
    }

    /**
     * @return array{root: array{props: stdClass}, content: list<array{type: string, props: stdClass}>}
     */
    public function toPuck(): array
    {
        return [
            'root' => ['props' => (object) $this->rootProps],
            'content' => array_map(
                fn (array $block): array => ['type' => $block['type'], 'props' => (object) $block['props']],
                $this->content,
            ),
        ];
    }

    /**
     * @return array{root: array{props: stdClass}, content: list<array{type: string, props: stdClass}>}
     */
    public function jsonSerialize(): array
    {
        return $this->toPuck();
    }

    /** @return list<int> */
    public function mediaIds(): array
    {
        $ids = [];

        foreach ($this->content as $block) {
            self::collectMediaIds($block['props'], $ids);
        }

        return array_values(array_unique($ids));
    }

    public function toJson(): string
    {
        return json_encode($this->toPuck(), JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }

    public static function isMediaKey(string $key): bool
    {
        return $key === 'imageId' || str_ends_with($key, 'ImageId');
    }

    /** @param  list<int>  $ids */
    private static function collectMediaIds(mixed $value, array &$ids): void
    {
        foreach (self::fields($value) as $key => $item) {
            if (is_string($key) && self::isMediaKey($key)) {
                if (is_int($item) && $item > 0) {
                    $ids[] = $item;
                }

                continue;
            }

            if (is_array($item) || $item instanceof stdClass) {
                self::collectMediaIds($item, $ids);
            }
        }
    }

    /** @return array<string, mixed> */
    private static function props(mixed $props): array
    {
        $result = [];

        foreach (self::fields($props) as $key => $value) {
            $result[(string) $key] = self::value($value);
        }

        return $result;
    }

    /** @return array<array-key, mixed> */
    private static function fields(mixed $value): array
    {
        if ($value instanceof stdClass) {
            return get_object_vars($value);
        }

        return is_array($value) ? $value : [];
    }

    private static function value(mixed $value): mixed
    {
        if (is_array($value) && array_is_list($value)) {
            return array_map(self::value(...), $value);
        }

        if (is_array($value) || $value instanceof stdClass) {
            $object = new stdClass;

            foreach (self::fields($value) as $key => $item) {
                $object->{(string) $key} = self::value($item);
            }

            return $object;
        }

        return $value;
    }
}
