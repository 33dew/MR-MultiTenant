<?php

namespace App\Orders;

use App\Models\Customer;

final readonly class CheckoutDetails
{
    public function __construct(
        public string $cartId,
        public ?Customer $customer,
        public ?string $email,
        public ?int $addressId,
        public ?ShippingAddress $shippingAddress,
        public ?int $cartVersion = null,
        public bool $acceptedTerms = false,
        public ?int $acceptedTermsId = null,
        public ?int $acceptedPrivacyId = null,
    ) {}
}
