<?php

use App\Media\MediaProcessor;
use Tests\TestCase;

uses(TestCase::class);

it('picks variant widths without upscaling', function (int $source, array $widths) {
    expect(MediaProcessor::targetWidths($source))->toBe($widths);
})->with([
    'tiny' => [120, [120]],
    'between' => [1000, [400, 800, 1000]],
    'exactly the largest' => [1600, [400, 800, 1600]],
    'larger' => [4000, [400, 800, 1600]],
]);
