<?php

namespace App\Http\Resources\Admin;

use App\Http\Resources\MediaResource as PublicMediaResource;
use App\Models\Media;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Media
 */
final class MediaResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            ...new PublicMediaResource($this->resource)->toArray($request),
            'original_name' => $this->original_name,
            'mime_type' => $this->mime_type,
            'size' => $this->size,
            'status' => $this->status,
            'created_at' => $this->created_at,
        ];
    }
}
