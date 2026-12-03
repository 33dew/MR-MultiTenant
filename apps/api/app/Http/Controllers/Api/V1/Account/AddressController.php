<?php

namespace App\Http\Controllers\Api\V1\Account;

use App\Customers\Actions\DeleteAddress;
use App\Customers\Actions\SaveAddress;
use App\Http\Controllers\Controller;
use App\Http\Requests\Account\CreateAddressRequest;
use App\Http\Requests\Account\UpdateAddressRequest;
use App\Http\Resources\AddressResource;
use App\Models\Address;
use App\Models\Customer;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

final class AddressController extends Controller
{
    public function index(#[CurrentUser('customer')] Customer $customer): AnonymousResourceCollection
    {
        return AddressResource::collection(
            $customer->addresses()->orderByDesc('is_default')->orderBy('id')->get(),
        );
    }

    public function store(CreateAddressRequest $request, SaveAddress $saveAddress, #[CurrentUser('customer')] Customer $customer): JsonResponse
    {
        $address = $saveAddress($customer, new Address, $request->addressAttributes(), $request->isDefault());

        return (new AddressResource($address))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function update(UpdateAddressRequest $request, SaveAddress $saveAddress, #[CurrentUser('customer')] Customer $customer, int $address): AddressResource
    {
        $address = $saveAddress($customer, $this->find($customer, $address), $request->addressAttributes(), $request->isDefault());

        return new AddressResource($address);
    }

    public function destroy(DeleteAddress $deleteAddress, #[CurrentUser('customer')] Customer $customer, int $address): Response
    {
        $deleteAddress($customer, $this->find($customer, $address));

        return response()->noContent();
    }

    private function find(Customer $customer, int $address): Address
    {
        return $customer->addresses()->findOrFail($address);
    }
}
