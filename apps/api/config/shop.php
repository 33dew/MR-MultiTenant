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

    'pages' => [
        'max_bytes' => (int) env('SHOP_PAGE_MAX_BYTES', 256 * 1024),
        'max_blocks' => 50,
        'cache_ttl' => (int) env('SHOP_PAGE_CACHE_TTL', 3600),
    ],
];
