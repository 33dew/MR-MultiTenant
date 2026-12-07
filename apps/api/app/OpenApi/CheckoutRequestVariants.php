<?php

namespace App\OpenApi;

use App\Http\Requests\CheckoutRequest;
use Dedoc\Scramble\Contracts\DocumentTransformer;
use Dedoc\Scramble\OpenApiContext;
use Dedoc\Scramble\Support\Generator\Combined\AnyOf;
use Dedoc\Scramble\Support\Generator\OpenApi;
use Dedoc\Scramble\Support\Generator\Schema;
use Dedoc\Scramble\Support\Generator\Types\ObjectType;
use Dedoc\Scramble\Support\Generator\Types\Type;

final class CheckoutRequestVariants implements DocumentTransformer
{
    private const array ADDRESS_FIELDS = ['full_name', 'street', 'city', 'postal_code', 'country_code'];

    private const array VARIANT_FIELDS = ['cart_id', 'cart_version', 'email', 'address_id', 'shipping_address'];

    public function handle(OpenApi $document, OpenApiContext $context): void
    {
        $schema = $document->components->schemas[CheckoutRequest::class] ?? null;

        if (! $schema instanceof Schema || ! $schema->type instanceof ObjectType) {
            return;
        }

        $properties = $schema->type->properties;
        $cartId = $properties['cart_id'] ?? null;
        $email = $properties['email'] ?? null;
        $addressId = $properties['address_id'] ?? null;
        $address = $properties['shipping_address'] ?? null;
        $cartVersion = $properties['cart_version'] ?? null;

        if (! $cartVersion instanceof Type || ! $cartId instanceof Type || ! $email instanceof Type || ! $addressId instanceof Type || ! $address instanceof ObjectType) {
            return;
        }

        $address = $address->clone();
        $address->setRequired(self::ADDRESS_FIELDS);
        $shared = array_filter(
            array_diff_key($properties, array_flip(self::VARIANT_FIELDS)),
            fn (mixed $type): bool => $type instanceof Type,
        );

        $guest = $this->object([
            'cart_id' => $cartId,
            'cart_version' => $cartVersion,
            'email' => $email,
            'shipping_address' => $address,
            ...$shared,
        ], ['cart_id', 'email', 'shipping_address'], 'Guest checkout: email and a shipping address are required.');

        $customer = $this->object([
            'cart_id' => $cartId,
            'cart_version' => $cartVersion,
            'email' => $email,
            'address_id' => $addressId,
            'shipping_address' => $address,
            ...$shared,
        ], ['cart_id'], 'Checkout with a customer token: send either address_id or shipping_address; email defaults to the account email.');

        $variants = new AnyOf;
        $variants->setItems([
            $document->components->addSchema('GuestCheckoutRequest', $this->schema($guest)),
            $document->components->addSchema('CustomerCheckoutRequest', $this->schema($customer)),
        ]);

        $document->components->schemas[CheckoutRequest::class] = $this->schema($variants);
    }

    /**
     * @param  array<string, Type>  $properties
     * @param  list<string>  $required
     */
    private function object(array $properties, array $required, string $description): ObjectType
    {
        $object = new ObjectType;

        foreach ($properties as $name => $type) {
            $object->addProperty($name, $type);
        }

        $object->setRequired($required);
        $object->setDescription($description);

        return $object;
    }

    private function schema(Type $type): Schema
    {
        $schema = Schema::fromType($type);
        assert($schema instanceof Schema);

        return $schema;
    }
}
