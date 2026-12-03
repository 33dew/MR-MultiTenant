<?php

namespace App\Customers\Actions;

use App\Models\Address;
use App\Models\Customer;
use Illuminate\Support\Facades\DB;

final readonly class DeleteAddress
{
    public function __invoke(Customer $customer, Address $address): void
    {
        DB::transaction(function () use ($customer, $address): void {
            Customer::query()->whereKey($customer->id)->lockForUpdate()->sole();

            $address->refresh();
            $address->delete();

            if ($address->is_default) {
                $customer->addresses()->latest('id')->first()?->update(['is_default' => true]);
            }
        });
    }
}
