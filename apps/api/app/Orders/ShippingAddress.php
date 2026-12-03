<?php

namespace App\Orders;

use App\Models\Address;

final readonly class ShippingAddress
{
    public function __construct(
        public string $fullName,
        public string $street,
        public string $city,
        public string $postalCode,
        public string $countryCode,
        public ?string $phone = null,
    ) {}

    public static function fromAddress(Address $address, ?string $phone = null): self
    {
        return new self($address->full_name, $address->street, $address->city, $address->postal_code, $address->country_code, $phone);
    }

    /** @param  array<array-key, mixed>  $data */
    public static function fromArray(array $data): self
    {
        $string = fn (string $key): string => is_string($data[$key] ?? null) ? $data[$key] : '';
        $phone = $data['phone'] ?? null;

        return new self(
            fullName: $string('full_name'),
            street: $string('street'),
            city: $string('city'),
            postalCode: $string('postal_code'),
            countryCode: $string('country_code'),
            phone: is_string($phone) && $phone !== '' ? $phone : null,
        );
    }

    /** @return array{full_name: string, street: string, city: string, postal_code: string, country_code: string, phone: string|null} */
    public function toArray(): array
    {
        return [
            'full_name' => $this->fullName,
            'street' => $this->street,
            'city' => $this->city,
            'postal_code' => $this->postalCode,
            'country_code' => $this->countryCode,
            'phone' => $this->phone,
        ];
    }

    /** @return list<string> */
    public function lines(): array
    {
        return array_values(array_filter([
            $this->fullName,
            $this->street,
            "{$this->postalCode} {$this->city}",
            $this->countryCode,
            $this->phone,
        ]));
    }
}
