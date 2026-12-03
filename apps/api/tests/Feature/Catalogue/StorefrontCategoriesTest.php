<?php

use App\Models\Category;
use App\Models\Store;

use function Pest\Laravel\getJson;

it('returns the category tree of the current store only', function () {
    $store = Store::factory()->withDomain('shop.test')->create();
    $other = Store::factory()->withDomain('other.test')->create();

    $decor = Category::factory()->for($store)->create(['name' => 'Dekoracje', 'slug' => 'dekoracje', 'position' => 1]);
    Category::factory()->for($store)->create(['name' => 'Figurki', 'slug' => 'figurki', 'position' => 0]);
    Category::factory()->childOf($decor)->create(['name' => 'Lampy', 'slug' => 'lampy', 'position' => 1]);
    Category::factory()->childOf($decor)->create(['name' => 'Doniczki', 'slug' => 'doniczki', 'position' => 0]);
    Category::factory()->for($other)->create(['slug' => 'obca']);

    getJson('/api/v1/categories', ['X-Store-Domain' => 'shop.test'])
        ->assertOk()
        ->assertJsonCount(2, 'data')
        ->assertJsonPath('data.0.slug', 'figurki')
        ->assertJsonPath('data.0.children', [])
        ->assertJsonPath('data.1.slug', 'dekoracje')
        ->assertJsonPath('data.1.children.0.slug', 'doniczki')
        ->assertJsonPath('data.1.children.1.slug', 'lampy')
        ->assertJsonMissing(['slug' => 'obca']);
});
