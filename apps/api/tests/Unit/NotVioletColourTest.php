<?php

use App\Rules\NotVioletColour;

it('recognises violet and lavender like the design system', function (string $hex, bool $violet) {
    expect(NotVioletColour::isViolet($hex))->toBe($violet);
})->with([
    'violet' => ['#7c3aed', true],
    'indigo' => ['#4f46e5', true],
    'lavender' => ['#e6e6fa', true],
    'magenta' => ['#ff00ff', true],
    'just above 236' => ['#2f37d4', true],
    'orange accent' => ['#c2410c', false],
    'blue accent' => ['#0f5fa8', false],
    'yellow accent' => ['#ffc21a', false],
    'pink beyond 320' => ['#ff0080', false],
    'just below 236' => ['#2b37d4', false],
    'blue below 236' => ['#2b4fd4', false],
    'cool grey' => ['#6b6b70', false],
    'black' => ['#000000', false],
]);
