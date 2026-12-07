<?php

namespace App\Media;

use App\Models\Media;
use App\Models\StorePage;

final readonly class PageMediaUsage
{
    public function sync(StorePage $page): void
    {
        $draft = $page->trashed() ? [] : $page->draft->mediaIds();
        $published = $page->trashed() ? [] : ($page->published?->mediaIds() ?? []);
        $referenced = array_values(array_unique([...$draft, ...$published]));
        $existing = $referenced === [] ? [] : Media::query()->whereKey($referenced)->sharedLock()->pluck('id')->map(fn (mixed $id): int => is_numeric($id) ? (int) $id : 0)->all();
        $rows = [];

        foreach ($existing as $id) {
            $rows[$id] = [
                'in_draft' => in_array($id, $draft, true),
                'in_published' => in_array($id, $published, true),
            ];
        }

        $page->media()->sync($rows);
    }
}
