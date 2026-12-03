<?php

namespace App\Http\Requests\Admin;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Validation\Rules\File;
use LogicException;

final class UploadProductImageRequest extends FormRequest
{
    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(): array
    {
        return [
            'image' => ['required', File::image()->types(['jpg', 'jpeg', 'png', 'webp'])->max(5 * 1024)],
            'alt' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function imageFile(): UploadedFile
    {
        $file = $this->file('image');

        return $file instanceof UploadedFile ? $file : throw new LogicException('The image has not been validated.');
    }

    public function alt(): ?string
    {
        return $this->filled('alt') ? $this->string('alt')->toString() : null;
    }
}
