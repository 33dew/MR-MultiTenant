<?php

namespace App\Http\Resources\Admin;

use App\Auth\IssuedToken;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property IssuedToken<User> $resource
 */
final class UserTokenResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'token' => $this->resource->plainTextToken,
            'token_type' => 'Bearer',
            'expires_at' => $this->resource->expiresAt,
            'user' => new UserResource($this->resource->user),
        ];
    }
}
