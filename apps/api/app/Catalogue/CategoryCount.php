<?php

namespace App\Catalogue;

final readonly class CategoryCount
{
    public function __construct(
        public string $slug,
        public int $count,
    ) {}
}
