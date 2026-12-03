<?php

use App\Models\Category;
use App\Models\Product;
use App\Models\Store;
use App\Stores\CurrentStore;

use function Pest\Laravel\assertDatabaseHas;
use function Pest\Laravel\deleteJson;
use function Pest\Laravel\getJson;
use function Pest\Laravel\patchJson;
use function Pest\Laravel\postJson;

/** @return array<string, string> */
function storeHeader(Store $store): array
{
    return ['X-Store-Id' => (string) $store->id];
}

it('requires a selected store', function () {
    getJson('/api/v1/admin/categories')->assertBadRequest();
    postJson('/api/v1/admin/categories', ['name' => 'Figurki'])->assertBadRequest();
});

it('lists the category tree of the selected store with product counts', function () {
    $store = Store::factory()->create();
    $parent = Category::factory()->for($store)->create(['slug' => 'dekoracje']);
    $child = Category::factory()->childOf($parent)->create(['slug' => 'lampy']);
    Category::factory()->create(['slug' => 'obca']);
    Product::factory()->count(2)->hasAttached($child)->create();

    getJson('/api/v1/admin/categories', storeHeader($store))
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.slug', 'dekoracje')
        ->assertJsonPath('data.0.products_count', 0)
        ->assertJsonPath('data.0.children.0.slug', 'lampy')
        ->assertJsonPath('data.0.children.0.products_count', 2);
});

it('creates a category in the selected store', function () {
    $store = Store::factory()->create();
    $parent = Category::factory()->for($store)->create();

    postJson('/api/v1/admin/categories', ['name' => 'Lampy i oświetlenie', 'parent_id' => $parent->id], storeHeader($store))
        ->assertCreated()
        ->assertJsonPath('data.slug', 'lampy-i-oswietlenie')
        ->assertJsonPath('data.store_id', $store->id)
        ->assertJsonPath('data.parent_id', $parent->id);
});

it('allows the same slug in different stores only', function () {
    $store = Store::factory()->create();
    $other = Store::factory()->create();
    Category::factory()->for($other)->create(['slug' => 'figurki']);

    postJson('/api/v1/admin/categories', ['name' => 'Figurki'], storeHeader($store))->assertCreated();
    postJson('/api/v1/admin/categories', ['name' => 'Figurki'], storeHeader($store))
        ->assertUnprocessable()
        ->assertJsonValidationErrors('slug');
});

it('rejects a parent from another store', function () {
    $store = Store::factory()->create();
    $foreignParent = Category::factory()->create();

    postJson('/api/v1/admin/categories', ['name' => 'Lampy', 'parent_id' => $foreignParent->id], storeHeader($store))
        ->assertUnprocessable()
        ->assertJsonValidationErrors('parent_id');
});

it('rejects moving a category into itself or its subtree', function () {
    $store = Store::factory()->create();
    $root = Category::factory()->for($store)->create();
    $child = Category::factory()->childOf($root)->create();
    $grandchild = Category::factory()->childOf($child)->create();

    foreach ([$root, $grandchild] as $target) {
        patchJson("/api/v1/admin/categories/{$root->id}", ['parent_id' => $target->id], storeHeader($store))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('parent_id');
    }

    patchJson("/api/v1/admin/categories/{$grandchild->id}", ['parent_id' => null], storeHeader($store))
        ->assertOk()
        ->assertJsonPath('data.parent_id', null);
});

it('makes categories of other stores inaccessible', function () {
    $store = Store::factory()->create();
    $foreign = Category::factory()->create(['name' => 'Obca']);

    getJson("/api/v1/admin/categories/{$foreign->id}", storeHeader($store))->assertNotFound();
    patchJson("/api/v1/admin/categories/{$foreign->id}", ['name' => 'Przejęta'], storeHeader($store))->assertNotFound();
    deleteJson("/api/v1/admin/categories/{$foreign->id}", [], storeHeader($store))->assertNotFound();

    assertDatabaseHas('categories', ['id' => $foreign->id, 'name' => 'Obca']);
});

it('refuses to delete a category with subcategories', function () {
    $store = Store::factory()->create();
    $parent = Category::factory()->for($store)->create();
    Category::factory()->childOf($parent)->create();

    deleteJson("/api/v1/admin/categories/{$parent->id}", [], storeHeader($store))->assertConflict();
});

it('deletes a leaf category', function () {
    $store = Store::factory()->create();
    $category = Category::factory()->for($store)->create();

    deleteJson("/api/v1/admin/categories/{$category->id}", [], storeHeader($store))->assertNoContent();

    expect(app(CurrentStore::class)->runAcrossAllStores(fn () => Category::query()->whereKey($category->id)->exists()))->toBeFalse();
});
