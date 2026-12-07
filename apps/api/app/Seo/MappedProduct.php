<?php

namespace App\Seo;

use App\Enums\Currency;
use App\Enums\ProductAvailability;
use App\Support\Money\Money;
use Carbon\CarbonImmutable;

final readonly class MappedProduct
{
    public function __construct(
        public string $slug,
        public string $name,
        public ?string $summary,
        public Money $price,
        public ProductAvailability $availability,
        public ?int $leadTimeDays,
        public CarbonImmutable $updatedAt,
    ) {}

    /** @param  array<mixed>  $cached */
    public static function fromCache(array $cached): ?self
    {
        $slug = $cached['slug'] ?? null;
        $name = $cached['name'] ?? null;
        $summary = $cached['summary'] ?? null;
        $amount = $cached['price'] ?? null;
        $currency = Currency::tryFrom(is_string($cached['currency'] ?? null) ? $cached['currency'] : '');
        $availability = ProductAvailability::tryFrom(is_string($cached['availability'] ?? null) ? $cached['availability'] : '');
        $leadTimeDays = $cached['lead_time_days'] ?? null;
        $updatedAt = $cached['updated_at'] ?? null;

        if (! is_string($slug) || ! is_string($name) || ! is_int($amount) || $currency === null || $availability === null || ! is_string($updatedAt)) {
            return null;
        }

        return new self(
            $slug,
            $name,
            is_string($summary) ? $summary : null,
            Money::of($amount, $currency),
            $availability,
            is_int($leadTimeDays) ? $leadTimeDays : null,
            CarbonImmutable::parse($updatedAt),
        );
    }

    /** @return array{slug: string, name: string, summary: string|null, price: int, currency: string, availability: string, lead_time_days: int|null, updated_at: string} */
    public function toCache(): array
    {
        return [
            'slug' => $this->slug,
            'name' => $this->name,
            'summary' => $this->summary,
            'price' => $this->price->amount,
            'currency' => $this->price->currency->value,
            'availability' => $this->availability->value,
            'lead_time_days' => $this->leadTimeDays,
            'updated_at' => $this->updatedAt->toIso8601String(),
        ];
    }
}
