<?php

namespace App\Seo;

use Carbon\CarbonImmutable;

final readonly class CatalogueMap
{
    /** @param  list<MappedCategory>  $categories */
    public function __construct(
        public array $categories,
        public int $productCount,
        public int $madeToOrderCount,
        public int $pageSize,
        public ?CarbonImmutable $updatedAt,
    ) {}

    public function lastPage(): int
    {
        return max(1, (int) ceil($this->productCount / max(1, $this->pageSize)));
    }

    public function hasPage(int $page): bool
    {
        return $page >= 1 && $page <= $this->lastPage();
    }

    /** @param  array<mixed>  $cached */
    public static function fromCache(array $cached): ?self
    {
        $categories = $cached['categories'] ?? null;
        $productCount = $cached['product_count'] ?? null;
        $madeToOrderCount = $cached['made_to_order_count'] ?? null;
        $pageSize = $cached['page_size'] ?? null;
        $updatedAt = $cached['updated_at'] ?? null;

        if (! is_array($categories) || ! is_int($productCount) || ! is_int($madeToOrderCount) || ! is_int($pageSize) || ($updatedAt !== null && ! is_string($updatedAt))) {
            return null;
        }

        $mapped = [];

        foreach ($categories as $item) {
            $category = is_array($item) ? MappedCategory::fromCache($item) : null;

            if ($category === null) {
                return null;
            }

            $mapped[] = $category;
        }

        return new self($mapped, $productCount, $madeToOrderCount, $pageSize, $updatedAt === null ? null : CarbonImmutable::parse($updatedAt));
    }

    /** @return array{categories: list<array<string, mixed>>, product_count: int, made_to_order_count: int, page_size: int, updated_at: string|null} */
    public function toCache(): array
    {
        return [
            'categories' => array_map(fn (MappedCategory $category): array => $category->toCache(), $this->categories),
            'product_count' => $this->productCount,
            'made_to_order_count' => $this->madeToOrderCount,
            'page_size' => $this->pageSize,
            'updated_at' => $this->updatedAt?->toIso8601String(),
        ];
    }
}
