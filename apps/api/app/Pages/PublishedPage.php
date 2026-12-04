<?php

namespace App\Pages;

use App\Models\StorePage;
use Carbon\CarbonImmutable;

final readonly class PublishedPage
{
    public function __construct(
        public string $slug,
        public string $title,
        public PageData $data,
        public CarbonImmutable $publishedAt,
    ) {}

    public static function of(StorePage $page): ?self
    {
        if ($page->published === null || $page->published_title === null || $page->published_at === null) {
            return null;
        }

        return new self($page->slug, $page->published_title, $page->published, $page->published_at->toImmutable());
    }

    /** @param  array<mixed>  $cached */
    public static function fromCache(array $cached): ?self
    {
        $slug = $cached['slug'] ?? null;
        $title = $cached['title'] ?? null;
        $data = $cached['data'] ?? null;
        $publishedAt = $cached['published_at'] ?? null;

        if (! is_string($slug) || ! is_string($title) || ! is_string($data) || ! is_string($publishedAt)) {
            return null;
        }

        return new self($slug, $title, PageData::fromJson($data), CarbonImmutable::parse($publishedAt));
    }

    /** @return array{slug: string, title: string, data: string, published_at: string} */
    public function toCache(): array
    {
        return [
            'slug' => $this->slug,
            'title' => $this->title,
            'data' => $this->data->toJson(),
            'published_at' => $this->publishedAt->toIso8601String(),
        ];
    }
}
