<?php

namespace App\Catalogue\Actions;

use App\Catalogue\CategoryHasChildren;
use App\Models\Category;
use App\Support\AdvisoryLock;
use Illuminate\Support\Facades\DB;

final readonly class DeleteCategory
{
    public function __invoke(Category $category): void
    {
        DB::transaction(function () use ($category): void {
            AdvisoryLock::forTransaction(SaveCategory::lockKey($category->store_id));

            if ($category->children()->exists()) {
                throw new CategoryHasChildren;
            }

            $category->delete();
        });
    }
}
