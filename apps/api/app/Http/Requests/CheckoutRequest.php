<?php

namespace App\Http\Requests;

use App\Http\Requests\Concerns\ValidatesBodyOnly;
use App\Models\Customer;
use App\Orders\CheckoutDetails;
use App\Orders\ShippingAddress;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

final class CheckoutRequest extends FormRequest
{
    use ValidatesBodyOnly;

    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(): array
    {
        $guest = $this->customer() === null;

        return [
            'cart_id' => ['required', 'uuid'],
            'cart_version' => ['nullable', 'integer:strict', 'min:1'],
            'email' => [$guest ? 'required' : 'nullable', 'string', 'email:rfc', 'max:255'],
            'address_id' => [$guest ? 'prohibited' : 'nullable', 'integer', 'min:1'],
            'shipping_address' => ['required_without:address_id', 'prohibits:address_id', 'array:full_name,street,city,postal_code,country_code,phone'],
            'shipping_address.full_name' => ['required_with:shipping_address', 'string', 'max:255'],
            'shipping_address.street' => ['required_with:shipping_address', 'string', 'max:255'],
            'shipping_address.city' => ['required_with:shipping_address', 'string', 'max:100'],
            'shipping_address.postal_code' => ['required_with:shipping_address', 'string', 'max:16'],
            'shipping_address.country_code' => ['required_with:shipping_address', 'string', 'regex:/^[A-Z]{2}$/'],
            'shipping_address.phone' => ['nullable', 'string', 'max:32', 'regex:/^\+?[0-9 ()-]{6,32}$/'],
            'accept_terms' => ['sometimes', 'boolean'],
            'accepted_terms_id' => ['nullable', 'integer', 'min:1'],
            'accepted_privacy_id' => ['nullable', 'integer', 'min:1'],
            'newsletter_consent' => ['sometimes', 'boolean'],
        ];
    }

    public function details(): CheckoutDetails
    {
        $email = trim($this->validatedString('email'));
        $address = $this->validated('shipping_address');
        $addressId = $this->validated('address_id');
        $cartVersion = $this->validated('cart_version');

        return new CheckoutDetails(
            cartId: mb_strtolower($this->validatedString('cart_id')),
            customer: $this->customer(),
            email: $email === '' ? null : mb_strtolower($email),
            addressId: is_numeric($addressId) ? (int) $addressId : null,
            shippingAddress: is_array($address) ? ShippingAddress::fromArray(array_map(
                fn (mixed $value): mixed => is_string($value) ? trim($value) : $value,
                $address,
            )) : null,
            cartVersion: is_numeric($cartVersion) ? (int) $cartVersion : null,
            acceptedTerms: $this->validatedBoolean('accept_terms'),
            acceptedTermsId: $this->validatedId('accepted_terms_id'),
            acceptedPrivacyId: $this->validatedId('accepted_privacy_id'),
        );
    }

    public function newsletterConsent(): bool
    {
        return $this->validatedBoolean('newsletter_consent');
    }

    private function validatedId(string $key): ?int
    {
        $value = $this->validated($key);

        return is_numeric($value) ? (int) $value : null;
    }

    private function customer(): ?Customer
    {
        $customer = $this->user('customer');

        return $customer instanceof Customer ? $customer : null;
    }
}
