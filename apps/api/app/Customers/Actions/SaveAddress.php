<?php

namespace App\Customers\Actions;

use App\Models\Address;
use App\Models\Customer;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final readonly class SaveAddress
{
    /** @param  array<string, mixed>  $attributes */
    public function __invoke(Customer $customer, Address $address, array $attributes, ?bool $isDefault): Address
    {
        return DB::transaction(function () use ($customer, $address, $attributes, $isDefault): Address {
            Customer::query()->whereKey($customer->id)->lockForUpdate()->sole();

            if ($address->exists) {
                $address->refresh();
            }

            if ($address->is_default && $isDefault === false) {
                throw ValidationException::withMessages([
                    'is_default' => 'Choose another default address instead of unsetting this one.',
                ]);
            }

            $others = $customer->addresses()->when($address->exists, fn ($query) => $query->whereKeyNot($address->id));
            $becomesDefault = $isDefault === true || ! $others->clone()->exists();

            if ($becomesDefault) {
                $others->clone()->where('is_default', true)->update(['is_default' => false]);
                $address->is_default = true;
            }

            $address->fill($attributes);
            $customer->addresses()->save($address);

            return $address;
        });
    }
}
