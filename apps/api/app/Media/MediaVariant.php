<?php

namespace App\Media;

final readonly class MediaVariant
{
    public function __construct(
        public int $width,
        public int $height,
        public string $path,
    ) {}

    /** @return list<self> */
    public static function listFromJson(string $json): array
    {
        $decoded = json_decode($json, true);
        $variants = [];

        foreach (is_array($decoded) ? $decoded : [] as $item) {
            if (is_array($item) && is_int($item['width'] ?? null) && is_int($item['height'] ?? null) && is_string($item['path'] ?? null)) {
                $variants[] = new self($item['width'], $item['height'], $item['path']);
            }
        }

        return $variants;
    }

    /** @param  array<mixed>  $variants */
    public static function listToJson(array $variants): string
    {
        $items = [];

        foreach ($variants as $variant) {
            if ($variant instanceof self) {
                $items[] = $variant->toArray();
            }
        }

        return json_encode($items, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES);
    }

    /** @return array{width: int, height: int, path: string} */
    public function toArray(): array
    {
        return ['width' => $this->width, 'height' => $this->height, 'path' => $this->path];
    }
}
