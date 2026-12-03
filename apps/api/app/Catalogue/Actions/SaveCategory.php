<?php

namespace App\Catalogue\Actions;

use App\Models\Category;
use App\Models\Collections\CategoryCollection;
use App\Stores\CurrentStore;
use App\Support\AdvisoryLock;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final readonly class SaveCategory
{
    public function __construct(private CurrentStore $currentStore) {}

    public static function lockKey(int $storeId): string
    {
        return "categories:{$storeId}";
    }

    /** @param  array<string, mixed>  $attributes */
    public function __invoke(Category $category, array $attributes): Category
    {
        return DB::transaction(function () use ($category, $attributes): Category {
            AdvisoryLock::forTransaction(self::lockKey($this->currentStore->require()->id));

            if ($category->exists) {
                $category->refresh();
            }

            $category->fill($attributes);

            if ($category->exists && $category->isDirty('parent_id') && $category->parent_id !== null) {
                $this->guardAgainstCycle($category, $category->parent_id);
            }

            $category->save();

            return $category;
        });
    }

    private function guardAgainstCycle(Category $category, int $parentId): void
    {
        $subtree = CategoryCollection::make(Category::query()->get()->all())->subtreeIdsOf($category);

        if (in_array($parentId, $subtree, true)) {
            throw ValidationException::withMessages([
                'parent_id' => 'A category cannot be moved into itself or its subcategory.',
            ]);
        }
    }
}
