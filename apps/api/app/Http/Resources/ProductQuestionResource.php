<?php

namespace App\Http\Resources;

use App\Catalogue\ProductQuestion;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property ProductQuestion $resource
 */
final class ProductQuestionResource extends JsonResource
{
    /** @return array{question: string, answer: string} */
    public function toArray(Request $request): array
    {
        return $this->resource->toArray();
    }
}
