<?php

use Dedoc\Scramble\Http\Middleware\RestrictedDocsAccess;

return [
    'api_path' => 'api',

    'info' => [
        'version' => env('API_VERSION', '1.0.0'),
        'description' => 'Multi-storefront commerce API. Storefront endpoints require the `X-Store-Domain` header; admin endpoints accept an optional `X-Store-Id` header.',
    ],

    'ui' => [
        'title' => 'MultiTenant API',
    ],

    'middleware' => [
        'web',
        RestrictedDocsAccess::class,
    ],
];
