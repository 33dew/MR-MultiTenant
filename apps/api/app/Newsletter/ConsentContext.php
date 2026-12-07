<?php

namespace App\Newsletter;

use Illuminate\Http\Request;

final readonly class ConsentContext
{
    public function __construct(
        public ?string $ipAddress,
    ) {}

    public static function fromRequest(Request $request): self
    {
        return new self($request->ip());
    }
}
