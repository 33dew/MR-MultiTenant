<?php

namespace App\Http\Requests\Admin;

use App\Rules\RasterImage;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Validation\Rules\File;

final class UploadMediaRequest extends FormRequest
{
    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(): array
    {
        return [
            'files' => ['required', 'array', 'min:1', 'max:'.config()->integer('shop.media.max_files')],
            'files.*' => [
                'required',
                File::image()->types(['jpg', 'jpeg', 'png', 'webp', 'avif'])->max(config()->integer('shop.media.max_kilobytes')),
                RasterImage::fromConfig(),
            ],
        ];
    }

    /** @return list<UploadedFile> */
    public function uploadedFiles(): array
    {
        $files = $this->file('files');

        return is_array($files) ? array_values($files) : [];
    }
}
