<?php

use App\Models\Category;
use App\Models\Collections\CategoryCollection;

function category(int $id, ?int $parentId, string $slug = ''): Category
{
    $category = new Category;
    $category->setRawAttributes(['id' => $id, 'parent_id' => $parentId, 'slug' => $slug ?: "c{$id}"]);

    return $category;
}

it('builds a tree from a flat list', function () {
    $tree = CategoryCollection::make([category(1, null), category(2, 1), category(3, 2), category(4, null)])->toTree();

    expect($tree->pluck('id')->all())->toBe([1, 4])
        ->and($tree->first()?->children->pluck('id')->all())->toBe([2]);
});

it('collects a subtree', function () {
    $categories = CategoryCollection::make([category(1, null), category(2, 1), category(3, 2), category(4, null)]);

    expect($categories->subtreeIdsOf(category(1, null)))->toBe([1, 2, 3]);
});

it('stops on a cycle', function () {
    $categories = CategoryCollection::make([category(1, 2), category(2, 1)]);

    expect($categories->subtreeIdsOf(category(1, 2)))->toBe([1, 2]);
});
