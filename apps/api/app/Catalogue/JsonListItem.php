<?php

namespace App\Catalogue;

interface JsonListItem
{
    /** @param  array<mixed>  $data */
    public static function fromArray(array $data): ?static;

    /** @return array<string, string> */
    public function toArray(): array;
}
