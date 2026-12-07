<?php

use App\Enums\PageBlockType;
use App\Models\Store;
use Illuminate\Support\Facades\Gate;

use function Pest\Laravel\get;
use function Pest\Laravel\getJson;
use function Pest\Laravel\putJson;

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
        ->assertJsonPath('paths./v1/admin/products/{product}.patch.requestBody.content.application/json.schema.$ref', '#/components/schemas/UpdateProductRequest');

    expect($spec->json('components.schemas.CreateProductRequest.required'))->toContain('name', 'sku', 'price')
        ->and($spec->json('components.schemas.UpdateProductRequest.required'))->toBeNull()
        ->and($spec->json('components.schemas.UpdateStoreRequest.required'))->toBeNull()
        ->and($spec->json('components.schemas.UpdateCategoryRequest.required'))->toBeNull();
});

it('documents updates as PATCH', function () {
    Gate::define('viewApiDocs', fn (mixed $user = null): bool => true);

    $spec = getJson('/docs/api.json')->assertOk();

    foreach (['/v1/admin/stores/{store}', '/v1/admin/products/{product}', '/v1/admin/categories/{category}'] as $path) {
        $methods = array_keys((array) $spec->json("paths.{$path}"));

        expect($methods)->toContain('patch')
            ->and(in_array('put', $methods, true))->toBeFalse();
    }
});

it('documents the types the resources really return', function () {
    Gate::define('viewApiDocs', fn (mixed $user = null): bool => true);

    $schemas = getJson('/docs/api.json')->assertOk()->json('components.schemas');
    assert(is_array($schemas));

    expect(data_get($schemas, 'ProductStoreResource.properties.is_visible.type'))->toBe('boolean')
        ->and(data_get($schemas, 'ProductStoreResource.properties.position.type'))->toBe('integer')
        ->and(data_get($schemas, 'ShippingAddressResource.properties.phone.type'))->toBe(['string', 'null'])
        ->and(data_get($schemas['App.Http.Resources.Admin.OrderResource'] ?? [], 'properties.allowed_transitions.items.$ref'))->toBe('#/components/schemas/OrderStatus')
        ->and(data_get($schemas, 'DashboardResource.properties.daily.items.$ref'))->toBe('#/components/schemas/DailySalesResource');
});

it('accepts updates only as PATCH', function () {
    actingAsAdmin();
    $store = Store::factory()->primary()->create();

    putJson("/api/v1/admin/stores/{$store->id}", ['name' => 'Nowa nazwa'])->assertMethodNotAllowed();
});

it('never documents a successful JSON response as a bare string', function () {
    Gate::define('viewApiDocs', fn (mixed $user = null): bool => true);

    $paths = getJson('/docs/api.json')->assertOk()->json('paths');
    assert(is_array($paths));

    $untyped = [];

    foreach ($paths as $path => $operations) {
        foreach ((array) $operations as $method => $operation) {
            foreach ((array) data_get($operation, 'responses', []) as $status => $response) {
                $schema = data_get($response, 'content.application/json.schema');

                if ((int) $status >= 200 && (int) $status < 300 && is_array($schema) && ($schema['type'] ?? null) === 'string') {
                    $untyped[] = strtoupper((string) $method)." {$path} {$status}";
                }
            }
        }
    }

    expect($untyped)->toBe([]);
});

it('documents every status a create or checkout endpoint returns', function () {
    Gate::define('viewApiDocs', fn (mixed $user = null): bool => true);

    $spec = getJson('/docs/api.json')->assertOk();
    $statuses = fn (string $path, string $method): array => array_map('strval', array_keys((array) $spec->json("paths.{$path}.{$method}.responses")));

    expect($statuses('/v1/carts', 'post'))->toContain('200', '201')
        ->and($statuses('/v1/checkout', 'post'))->toContain('200', '201', '404', '409', '422')
        ->and($statuses('/v1/carts/{cart}/items', 'post'))->toContain('409')
        ->and($statuses('/v1/admin/orders/{order}/status', 'patch'))->toContain('409')
        ->and($statuses('/v1/admin/stores/{store}', 'delete'))->toContain('409')
        ->and($statuses('/v1/admin/categories/{category}', 'delete'))->toContain('409');

    foreach (['/v1/admin/stores', '/v1/admin/products', '/v1/admin/categories', '/v1/admin/products/{product}/images', '/v1/me/addresses', '/v1/auth/register'] as $path) {
        expect($statuses($path, 'post'))->toContain('201')
            ->and(in_array('200', $statuses($path, 'post'), true))->toBeFalse();
    }

    foreach (['200', '201'] as $status) {
        $spec->assertJsonPath("paths./v1/carts.post.responses.{$status}.content.application/json.schema.properties.data.\$ref", '#/components/schemas/CartResource')
            ->assertJsonPath("paths./v1/checkout.post.responses.{$status}.content.application/json.schema.properties.data.allOf.0.\$ref", '#/components/schemas/OrderResource');
    }

    expect($statuses('/v1/admin/stores', 'post'))->toContain('409')
        ->and($statuses('/v1/me/orders/{number}', 'get'))->toContain('404')
        ->and($statuses('/v1/admin/categories', 'get'))->toContain('400')
        ->and($statuses('/v1/carts', 'post'))->toContain('401', '403')
        ->and($statuses('/v1/checkout', 'post'))->toContain('401', '403');

    $spec
        ->assertJsonPath('paths./v1/checkout.post.responses.409.$ref', '#/components/responses/ConflictException');
});

it('documents pagination of the customer orders', function () {
    Gate::define('viewApiDocs', fn (mixed $user = null): bool => true);

    $parameters = collect((array) getJson('/docs/api.json')->assertOk()->json('paths./v1/me/orders.get.parameters'))
        ->filter(fn (mixed $parameter): bool => data_get($parameter, 'in') === 'query')
        ->keyBy(fn (mixed $parameter): string => is_string($name = data_get($parameter, 'name')) ? $name : '');

    expect($parameters->keys()->all())->toContain('page', 'per_page')
        ->and(data_get($parameters->get('per_page'), 'schema.maximum'))->toBe(100)
        ->and(data_get($parameters->get('per_page'), 'schema.default'))->toBe(20);
});

it('documents the guest and the customer checkout as separate variants', function () {
    Gate::define('viewApiDocs', fn (mixed $user = null): bool => true);

    $schemas = getJson('/docs/api.json')->assertOk()->json('components.schemas');
    assert(is_array($schemas));

    expect(data_get($schemas, 'CheckoutRequest.anyOf.*.$ref'))->toBe([
        '#/components/schemas/GuestCheckoutRequest',
        '#/components/schemas/CustomerCheckoutRequest',
    ])
        ->and(data_get($schemas, 'GuestCheckoutRequest.required'))->toBe(['cart_id', 'email', 'shipping_address'])
        ->and(data_get($schemas, 'GuestCheckoutRequest.properties.shipping_address.required'))->toBe(['full_name', 'street', 'city', 'postal_code', 'country_code'])
        ->and(array_key_exists('address_id', (array) data_get($schemas, 'GuestCheckoutRequest.properties')))->toBeFalse()
        ->and(data_get($schemas, 'CustomerCheckoutRequest.required'))->toBe(['cart_id'])
        ->and(array_keys((array) data_get($schemas, 'CustomerCheckoutRequest.properties')))->toContain('address_id', 'shipping_address', 'email');
});

it('documents the cart idempotency key and version', function () {
    Gate::define('viewApiDocs', fn (mixed $user = null): bool => true);

    $spec = getJson('/docs/api.json')->assertOk();
    $header = collect((array) $spec->json('paths./v1/carts.post.parameters'))->firstWhere('name', 'Idempotency-Key');

    expect(data_get($header, 'in'))->toBe('header')
        ->and(data_get($header, 'required'))->toBeFalsy()
        ->and($spec->json('paths./v1/carts.post.requestBody'))->toBeNull()
        ->and($spec->json('components.schemas.CartResource.properties.version.type'))->toBe('integer')
        ->and(array_keys((array) $spec->json('components.schemas.CustomerCheckoutRequest.properties')))->toContain('cart_version')
        ->and($spec->json('components.responses.ConflictException.content.application/json.schema.required'))->toBe(['message', 'reason']);
});

it('documents whether the storefront store is the primary one', function () {
    Gate::define('viewApiDocs', fn (mixed $user = null): bool => true);

    $schema = getJson('/docs/api.json')->assertOk()->json('components.schemas.StoreResource');

    expect(data_get($schema, 'properties.is_primary.type'))->toBe('boolean')
        ->and(data_get($schema, 'required'))->toContain('is_primary');
});

it('documents the store pages and the theme preset', function () {
    Gate::define('viewApiDocs', fn (mixed $user = null): bool => true);

    $spec = getJson('/docs/api.json')->assertOk();
    $statuses = fn (string $path, string $method): array => array_map('strval', array_keys((array) $spec->json("paths.{$path}.{$method}.responses")));
    $page = '/v1/admin/stores/{store}/pages/{slug}';

    expect($statuses($page, 'put'))->toContain('200', '201', '409', '422')
        ->and($statuses("{$page}/publish", 'post'))->toContain('200', '409', '422')
        ->and($statuses("{$page}/publish", 'delete'))->toContain('200')
        ->and($statuses($page, 'delete'))->toContain('204')
        ->and($statuses('/v1/pages/{slug}', 'get'))->toContain('200', '404')
        ->and(collect((array) $spec->json("paths.{$page}.put.parameters"))->pluck('name')->all())->not->toContain('X-Store-Id')
        ->and($spec->json('components.schemas.PageResource.properties.published.$ref'))->toBe('#/components/schemas/PageData')
        ->and($spec->json('components.schemas.PageData.properties.content.items.properties.type.$ref'))->toBe('#/components/schemas/PageBlockType')
        ->and($spec->json('components.schemas.PageBlockType.enum'))->toBe(array_map(fn (PageBlockType $type): string => $type->value, PageBlockType::cases()))
        ->and($spec->json('components.schemas.StoreResource.properties.theme.properties.preset.$ref'))->toBe('#/components/schemas/ThemePreset')
        ->and($spec->json('components.schemas.ThemePreset.enum'))->toBe(['druk', 'auto', 'zabawki']);
});

it('documents the media library', function () {
    Gate::define('viewApiDocs', fn (mixed $user = null): bool => true);

    $spec = getJson('/docs/api.json')->assertOk();
    $statuses = fn (string $path, string $method): array => array_map('strval', array_keys((array) $spec->json("paths.{$path}.{$method}.responses")));

    expect($statuses('/v1/admin/media', 'post'))->toContain('201', '422')
        ->and($statuses('/v1/admin/media/{media}', 'delete'))->toContain('204', '409')
        ->and($statuses('/v1/admin/products/{product}/images', 'post'))->toContain('201', '422')
        ->and($spec->json('paths./v1/admin/media.post.requestBody.content.multipart/form-data.schema.$ref'))->toBe('#/components/schemas/UploadMediaRequest')
        ->and($spec->json('components.schemas.UploadMediaRequest.properties.files.items.format'))->toBe('binary')
        ->and($spec->json('components.schemas.MediaResource.properties.focal_point.properties.x.type'))->toBe('integer')
        ->and($spec->json('components.schemas.MediaResource.properties.variants.items.properties.url.type'))->toBe('string');
});
