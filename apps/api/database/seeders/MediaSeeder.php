<?php

namespace Database\Seeders;

use Database\Seeders\Support\PlaceholderMedia;
use Illuminate\Database\Seeder;

class MediaSeeder extends Seeder
{
    public function __construct(private readonly PlaceholderMedia $placeholders) {}

    public function run(): void
    {
        foreach ($this->library() as $index => [$key, $name, $alt, $accent, $width, $height]) {
            $this->placeholders->create("library/{$key}", $name, $alt, $accent, $width, $height, $index);
        }
    }

    /** @return list<array{string, string, string, string, int, int}> */
    private function library(): array
    {
        return [
            ['warsztat', 'warsztat.png', 'Wzór: warstwy wydruku z pomarańczowym kołem', '#c2410c', 1600, 1200],
            ['kokpit', 'kokpit.png', 'Wzór: warstwy wydruku z niebieskim kwadratem', '#0f5fa8', 1600, 1200],
            ['plac-zabaw', 'plac-zabaw.png', 'Wzór: warstwy wydruku z żółtym paskiem', '#ffc21a', 1600, 1200],
            ['filament', 'filament.png', 'Wzór: zielone koło na tle warstw', '#166534', 1200, 1200],
            ['dysza', 'dysza.png', 'Wzór: czerwony kwadrat na tle warstw', '#b42318', 1200, 1500],
            ['szpula', 'szpula.png', 'Wzór: grafitowy pasek na tle warstw', '#4f4f55', 1600, 900],
        ];
    }
}
