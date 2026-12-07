<?php

use App\Pages\PageData;

it('collects media ids from image fields at any depth', function () {
    $page = PageData::fromJson(json_encode([
        'root' => ['props' => []],
        'content' => [
            ['type' => 'Hero', 'props' => ['id' => 'a', 'imageId' => 3, 'title' => 'x']],
            ['type' => 'Gallery', 'props' => ['id' => 'b', 'items' => [['imageId' => 5], ['imageId' => 3], ['imageId' => '9'], ['imageId' => -1], ['imageId' => null]]]],
            ['type' => 'Banner', 'props' => ['id' => 'c', 'backgroundImageId' => 7, 'image' => 11]],
        ],
    ], JSON_THROW_ON_ERROR));

    expect($page->mediaIds())->toBe([3, 5, 7]);
});
