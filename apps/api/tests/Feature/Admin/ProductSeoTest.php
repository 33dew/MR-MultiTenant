<?php

use App\Models\Category;
use App\Models\Product;
use App\Models\Store;

use function Pest\Laravel\getJson;
use function Pest\Laravel\patchJson;
use function Pest\Laravel\postJson;

it('saves seo fields, specification, faq and lead time of a product', function () {
    $store = Store::factory()->withDomain('shop.test')->create();
    $product = Product::factory()->inStore($store)->create(['slug' => 'lampka', 'stock_quantity' => null]);

    patchJson("/api/v1/admin/products/{$product->id}", [
        'meta_title' => 'Lampka nocna z druku 3D',
        'meta_description' => 'Lampka drukowana spiralnie.',
        'lead_time_days' => 4,
        'specs' => [
            ['label' => 'Materiał', 'value' => 'PLA'],
            ['label' => 'Wymiary', 'value' => 'Ø 110 × 190 mm'],
        ],
        'faq' => [
            ['question' => 'Czy LED jest w zestawie?', 'answer' => 'Tak, z kablem USB-C.'],
        ],
    ])
        ->assertOk()
        ->assertJsonPath('data.lead_time_days', 4)
        ->assertJsonPath('data.specs.1', ['label' => 'Wymiary', 'value' => 'Ø 110 × 190 mm'])
        ->assertJsonPath('data.faq.0.question', 'Czy LED jest w zestawie?');

    getJson('/api/v1/products/lampka', storefront('shop.test'))
        ->assertOk()
        ->assertJsonPath('data.meta_title', 'Lampka nocna z druku 3D')
        ->assertJsonPath('data.meta_description', 'Lampka drukowana spiralnie.')
        ->assertJsonPath('data.lead_time_days', 4)
        ->assertJsonPath('data.specs.0', ['label' => 'Materiał', 'value' => 'PLA'])
        ->assertJsonPath('data.faq.0.answer', 'Tak, z kablem USB-C.');

    getJson('/api/v1/products', storefront('shop.test'))->assertJsonPath('data.0.lead_time_days', 4);

    patchJson("/api/v1/admin/products/{$product->id}", ['specs' => [], 'faq' => []])
        ->assertOk()
        ->assertJsonPath('data.specs', [])
        ->assertJsonPath('data.faq', []);
});

it('creates a product with an empty specification and faq by default', function () {
    postJson('/api/v1/admin/products', ['name' => 'Nowy', 'sku' => 'NEW-1', 'price' => 1000])
        ->assertCreated()
        ->assertJsonPath('data.specs', [])
        ->assertJsonPath('data.faq', [])
        ->assertJsonPath('data.meta_title', null);
});

it('validates the product facts', function (array $payload, string $field) {
    $product = Product::factory()->create();

    patchJson("/api/v1/admin/products/{$product->id}", $payload)
        ->assertUnprocessable()
        ->assertJsonValidationErrors($field);
})->with([
    'zero lead time' => [['lead_time_days' => 0], 'lead_time_days'],
    'spec without a value' => [['specs' => [['label' => 'Materiał']]], 'specs.0.value'],
    'spec with an extra key' => [['specs' => [['label' => 'A', 'value' => 'B', 'unit' => 'mm']]], 'specs.0'],
    'question without an answer' => [['faq' => [['question' => 'Co?']]], 'faq.0.answer'],
    'repeated spec label' => [['specs' => [['label' => 'Materiał', 'value' => 'PLA'], ['label' => 'materiał', 'value' => 'PETG']]], 'specs.1.label'],
    'repeated question' => [['faq' => [['question' => 'Co?', 'answer' => 'A'], ['question' => 'Co?', 'answer' => 'B']]], 'faq.1.question'],
    'too long meta description' => [['meta_description' => str_repeat('a', 501)], 'meta_description'],
    'too many specs' => [['specs' => array_fill(0, 31, ['label' => 'A', 'value' => 'B'])], 'specs'],
]);

it('saves the description and seo fields of a category', function () {
    $store = Store::factory()->withDomain('shop.test')->create();
    $category = Category::factory()->for($store)->create(['slug' => 'doniczki']);

    patchJson("/api/v1/admin/categories/{$category->id}", [
        'description' => 'Geometryczne i wiszące.',
        'meta_title' => 'Doniczki z druku 3D',
        'meta_description' => 'Doniczki drukowane w Polsce.',
    ], ['X-Store-Id' => (string) $store->id])
        ->assertOk()
        ->assertJsonPath('data.description', 'Geometryczne i wiszące.');

    getJson('/api/v1/categories', storefront('shop.test'))
        ->assertOk()
        ->assertJsonPath('data.0.description', 'Geometryczne i wiszące.')
        ->assertJsonPath('data.0.meta_title', 'Doniczki z druku 3D')
        ->assertJsonPath('data.0.meta_description', 'Doniczki drukowane w Polsce.');
});
