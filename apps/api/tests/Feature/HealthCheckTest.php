<?php

use function Pest\Laravel\get;
use function Pest\Laravel\getJson;

it('responds on the health check endpoint', function () {
    get('/up')->assertOk();
});

it('returns the application name on the root endpoint', function () {
    getJson('/')->assertOk()->assertJson(['name' => config('app.name')]);
});
