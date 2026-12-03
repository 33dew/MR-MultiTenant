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

it('documents the catalogue endpoints', function () {
    Gate::define('viewApiDocs', fn (mixed $user = null): bool => true);

    $spec = getJson('/docs/api.json')->assertOk();

    expect(array_keys((array) $spec->json('paths')))->toContain(
        '/v1/categories',
        '/v1/products',
        '/v1/products/{slug}',
        '/v1/admin/stores',
        '/v1/admin/stores/{store}',
        '/v1/admin/products',
        '/v1/admin/products/{product}',
        '/v1/admin/products/{product}/images',
        '/v1/admin/products/{product}/images/{image}',
        '/v1/admin/categories',
        '/v1/admin/categories/{category}',
    );

    $storeHeader = function (string $path) use ($spec): array {
        $parameter = collect((array) $spec->json("paths.{$path}.get.parameters"))->firstWhere('name', 'X-Store-Id');

        return is_array($parameter) ? $parameter : [];
    };

    expect($storeHeader('/v1/admin/categories'))->toMatchArray(['in' => 'header', 'required' => true])
        ->and($storeHeader('/v1/admin/products'))->toMatchArray(['in' => 'header'])
        ->and(array_key_exists('required', $storeHeader('/v1/admin/products')))->toBeFalse();
});

it('documents partial updates without required fields', function () {
    Gate::define('viewApiDocs', fn (mixed $user = null): bool => true);

    $spec = getJson('/docs/api.json')
        ->assertOk()
        ->assertJsonPath('paths./v1/admin/products.post.requestBody.content.application/json.schema.$ref', '#/components/schemas/CreateProductRequest')
        ->assertJsonPath('paths./v1/admin/products/{product}.put.requestBody.content.application/json.schema.$ref', '#/components/schemas/UpdateProductRequest');

    expect($spec->json('components.schemas.CreateProductRequest.required'))->toContain('name', 'sku', 'price')
        ->and($spec->json('components.schemas.UpdateProductRequest.required'))->toBeNull()
        ->and($spec->json('components.schemas.UpdateStoreRequest.required'))->toBeNull()
        ->and($spec->json('components.schemas.UpdateCategoryRequest.required'))->toBeNull();
});
