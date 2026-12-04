<?php

namespace Database\Factories;

use App\Enums\PageBlockType;
use App\Models\Store;
use App\Models\StorePage;
use App\Pages\PageData;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<StorePage> */
class StorePageFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'store_id' => Store::factory(),
            'slug' => StorePage::HOME,
            'title' => 'Strona główna',
            'draft' => self::hero(fake()->sentence(4)),
            'version' => 1,
        ];
    }

    public function published(): static
    {
        return $this->afterMaking(fn (StorePage $page) => $page->publishDraft());
    }

    public static function hero(string $title): PageData
    {
        return new PageData([[
            'type' => PageBlockType::Hero->value,
            'props' => ['id' => 'Hero-'.Str::lower(Str::random(8)), 'title' => $title],
        ]]);
    }
}
