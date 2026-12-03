<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ListCustomersRequest;
use App\Http\Resources\Admin\CustomerResource;
use App\Models\Customer;
use App\Stores\CurrentStore;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class CustomerController extends Controller
{
    private const int RECENT_ORDERS = 20;

    public function index(ListCustomersRequest $request, CurrentStore $currentStore): AnonymousResourceCollection
    {
        $query = Customer::query()->with('registeredStore')->withCount('orders');
        $store = $currentStore->get();
        $search = $request->search();

        if ($store !== null) {
            $query->where(fn (Builder $query) => $query->whereHas('orders')->orWhere('registered_store_id', $store->id));
        }

        if ($search !== null) {
            $pattern = '%'.addcslashes($search, '\\%_').'%';
            $query->where(fn (Builder $query) => $query
                ->whereLike('email', $pattern)
                ->orWhereLike('first_name', $pattern)
                ->orWhereLike('last_name', $pattern));
        }

        $customers = $query
            ->latest()
            ->orderByDesc('id')
            ->paginate($request->perPage())
            ->withQueryString();

        return CustomerResource::collection($customers);
    }

    public function show(Customer $customer): CustomerResource
    {
        return new CustomerResource($customer->loadCount('orders')->load([
            'registeredStore',
            'addresses' => fn (HasMany $addresses) => $addresses->orderByDesc('is_default')->orderBy('id'),
            'orders' => fn (HasMany $orders) => $orders
                ->with('store')
                ->withCount('items')
                ->latest('placed_at')
                ->orderByDesc('id')
                ->limit(self::RECENT_ORDERS),
        ]));
    }
}
