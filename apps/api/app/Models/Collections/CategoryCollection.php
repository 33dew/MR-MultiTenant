<?php

namespace App\Models\Collections;

use App\Models\Category;
use Illuminate\Database\Eloquent\Collection;

/**
 * @extends Collection<int, Category>
 */
final class CategoryCollection extends Collection
{
    public function toTree(): self
    {
        $childrenByParent = $this->childrenByParent();

        foreach ($this->items as $category) {
            $category->setRelation('children', new self($childrenByParent[$category->id] ?? []));
        }

        return $this->filter(fn (Category $category): bool => $category->parent_id === null)->values();
    }

    public function findBySlug(string $slug): ?Category
    {
        return $this->first(fn (Category $category): bool => $category->slug === $slug);
    }

    /** @return list<int> */
    public function subtreeIdsOf(Category $root): array
    {
        $childrenByParent = $this->childrenByParent();
        $visited = [$root->id => true];
        $queue = [$root->id];

        while ($queue !== []) {
            $id = array_shift($queue);

            foreach ($childrenByParent[$id] ?? [] as $child) {
                if (! isset($visited[$child->id])) {
                    $visited[$child->id] = true;
                    $queue[] = $child->id;
                }
            }
        }

        return array_keys($visited);
    }

    /** @return array<int, list<Category>> */
    private function childrenByParent(): array
    {
        $childrenByParent = [];

        foreach ($this->items as $category) {
            if ($category->parent_id !== null) {
                $childrenByParent[$category->parent_id][] = $category;
            }
        }

        return $childrenByParent;
    }
}
