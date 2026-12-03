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
];
