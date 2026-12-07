<?php

namespace App\Newsletter;

use App\Models\Store;

final readonly class NewsletterConsent
{
    public function __construct(
        public int $version,
        public string $text,
    ) {}

    public static function current(Store $store): self
    {
        $version = config()->integer('shop.newsletter.consent_version');
        $text = __("newsletter.consent.{$version}", locale: $store->locale);

        return new self($version, is_string($text) ? $text : '');
    }
}
