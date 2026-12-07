<?php

namespace App\Media\Actions;

use App\Media\MediaProcessing;
use App\Models\Media;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

final readonly class UploadMedia
{
    public function __construct(private MediaProcessing $processing) {}

    /**
     * @param  list<UploadedFile>  $files
     * @return list<Media>
     */
    public function __invoke(array $files): array
    {
        $stored = [];

        try {
            $media = DB::transaction(function () use ($files, &$stored): array {
                $created = [];

                foreach ($files as $file) {
                    $path = $this->store($file);
                    $stored[] = $path;
                    $created[] = $this->create($file, $path);
                }

                return $created;
            });
        } catch (Throwable $exception) {
            Storage::disk(Media::ORIGINALS_DISK)->delete($stored);

            throw $exception;
        }

        foreach ($media as $item) {
            $this->processing->start($item);
        }

        return $media;
    }

    private function store(UploadedFile $file): string
    {
        $extension = $file->guessExtension() ?? 'bin';
        $path = $file->storeAs('media/'.Str::uuid7()->toString(), "original.{$extension}", Media::ORIGINALS_DISK);

        if ($path === false) {
            throw new RuntimeException('The uploaded image could not be stored.');
        }

        return $path;
    }

    private function create(UploadedFile $file, string $path): Media
    {
        $dimensions = getimagesize($file->getRealPath());

        return Media::query()->create([
            'disk' => Media::ORIGINALS_DISK,
            'path' => $path,
            'original_name' => Str::limit($file->getClientOriginalName(), 250, ''),
            'mime_type' => (string) $file->getMimeType(),
            'size' => (int) $file->getSize(),
            'width' => $dimensions === false ? null : $dimensions[0],
            'height' => $dimensions === false ? null : $dimensions[1],
        ]);
    }
}
