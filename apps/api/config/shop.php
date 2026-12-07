<?php

return [
    'admin_locale' => 'pl',

    'shipping' => [
        'flat_rates' => [
            'PLN' => (int) env('SHOP_SHIPPING_FLAT_RATE_PLN', 1499),
            'EUR' => (int) env('SHOP_SHIPPING_FLAT_RATE_EUR', 499),
            'USD' => (int) env('SHOP_SHIPPING_FLAT_RATE_USD', 599),
        ],
    ],

    'cart' => [
        'lifetime_days' => (int) env('SHOP_CART_LIFETIME_DAYS', 30),
        'max_quantity' => 99,
    ],

    'media' => [
        'widths' => [400, 800, 1600],
        'quality' => 80,
        'max_kilobytes' => (int) env('SHOP_MEDIA_MAX_KILOBYTES', 10 * 1024),
        'max_dimension' => 8000,
        'max_pixels' => 40_000_000,
        'max_files' => 20,
    ],

    'pages' => [
        'max_bytes' => (int) env('SHOP_PAGE_MAX_BYTES', 256 * 1024),
        'max_blocks' => 50,
        'max_media' => 100,
        'cache_ttl' => (int) env('SHOP_PAGE_CACHE_TTL', 3600),
    ],

    'legal' => [
        'timezone' => env('SHOP_LEGAL_TIMEZONE', 'Europe/Warsaw'),
        'max_body_length' => 100_000,
    ],

    'newsletter' => [
        'confirm_ttl_hours' => (int) env('SHOP_NEWSLETTER_CONFIRM_TTL_HOURS', 48),
        'consent_version' => 1,
        'confirmation_mails_per_hour' => 5,
    ],

    'seo' => [
        'catalogue_map_ttl' => (int) env('SHOP_CATALOGUE_MAP_TTL', 600),
        'sitemap_page_size' => (int) env('SHOP_SITEMAP_PAGE_SIZE', 5000),
    ],
];
