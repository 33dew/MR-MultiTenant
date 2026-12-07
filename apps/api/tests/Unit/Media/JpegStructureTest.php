<?php

use App\Media\JpegStructure;

function jpegBytes(bool $progressive = false): string
{
    $image = imagecreatetruecolor(320, 240);
    imagefilledellipse($image, 160, 120, 200, 150, (int) imagecolorallocate($image, 200, 80, 20));
    imageinterlace($image, $progressive);
    ob_start();
    imagejpeg($image, null, 85);

    return (string) ob_get_clean();
}

it('accepts a complete baseline and progressive jpeg', function (bool $progressive) {
    expect(JpegStructure::isComplete(jpegBytes($progressive)))->toBeTrue();
})->with(['baseline' => false, 'progressive' => true]);

it('accepts data appended after the end of the image', function () {
    expect(JpegStructure::isComplete(jpegBytes()."\x00\x00ftypmp42"))->toBeTrue();
});

it('refuses a jpeg cut short', function (bool $progressive, float $kept) {
    $bytes = jpegBytes($progressive);

    expect(JpegStructure::isComplete(substr($bytes, 0, (int) (strlen($bytes) * $kept))))->toBeFalse();
})->with([
    'baseline at a half' => [false, 0.5],
    'progressive at a half' => [true, 0.5],
    'in the headers' => [false, 0.02],
]);

it('refuses a jpeg without its end marker', function () {
    expect(JpegStructure::isComplete(substr(jpegBytes(), 0, -2)))->toBeFalse();
});

it('refuses data that is not a jpeg', function () {
    expect(JpegStructure::isComplete('not an image'))->toBeFalse()
        ->and(JpegStructure::isComplete(''))->toBeFalse();
});
