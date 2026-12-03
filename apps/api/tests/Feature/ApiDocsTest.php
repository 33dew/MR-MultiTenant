<?php

use Illuminate\Support\Facades\Gate;

use function Pest\Laravel\get;
use function Pest\Laravel\getJson;

it('hides the API docs outside the local environment', function () {
    get('/docs/api')->assertForbidden();
});

it('documents the store endpoint with the store domain header', function () {
    Gate::define('viewApiDocs', fn (mixed $user = null): bool => true);

    getJson('/docs/api.json')
        ->assertOk()
        ->assertJsonPath('paths./v1/store.get.parameters.0.name', 'X-Store-Domain')
        ->assertJsonPath('paths./v1/store.get.parameters.0.in', 'header')
        ->assertJsonPath('paths./v1/store.get.parameters.0.required', true);
});
