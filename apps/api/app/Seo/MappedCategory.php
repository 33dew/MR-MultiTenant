<?php

namespace App\Seo;

use Carbon\CarbonImmutable;

final readonly class MappedCategory
{
    public function __construct(
        public string $slug,
        public string $name,
        public ?string $parentSlug,
        public ?string $description,
        public CarbonImmutable $updatedAt,
    ) {}

    /** @param  array<mixed>  $cached */
    public static function fromCache(array $cached): ?self
    {
        $slug = $cached['slug'] ?? null;
        $name = $cached['name'] ?? null;
        $parentSlug = $cached['parent_slug'] ?? null;
        $description = $cached['description'] ?? null;
        $updatedAt = $cached['updated_at'] ?? null;

        if (! is_string($slug) || ! is_string($name) || ! is_string($updatedAt)) {
            return null;
        }

        return new self(
            $slug,
            $name,
            is_string($parentSlug) ? $parentSlug : null,
            is_string($description) ? $description : null,
            CarbonImmutable::parse($updatedAt),
        );
    }

    /** @return array{slug: string, name: string, parent_slug: string|null, description: string|null, updated_at: string} */
    public function toCache(): array
    {
        return [
            'slug' => $this->slug,
            'name' => $this->name,
            'parent_slug' => $this->parentSlug,
            'description' => $this->description,
            'updated_at' => $this->updatedAt->toIso8601String(),
        ];
    }
}
