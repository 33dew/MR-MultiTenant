<?php

namespace App\Catalogue;

final readonly class ProductSpec implements JsonListItem
{
    public function __construct(
        public string $label,
        public string $value,
    ) {}

    /** @param  array<mixed>  $data */
    public static function fromArray(array $data): ?static
    {
        $label = $data['label'] ?? null;
        $value = $data['value'] ?? null;

        return is_string($label) && is_string($value) ? new self($label, $value) : null;
    }

    /** @return array{label: string, value: string} */
    public function toArray(): array
    {
        return ['label' => $this->label, 'value' => $this->value];
    }
}
