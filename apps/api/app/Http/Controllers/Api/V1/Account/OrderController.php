<?php

namespace App\Http\Controllers\Api\V1\Account;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Customer;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class OrderController extends Controller
{
    public function index(#[CurrentUser('customer')] Customer $customer): AnonymousResourceCollection
    {
        $orders = $customer->orders()
            ->with('items')
            ->latest('placed_at')
            ->orderByDesc('id')
            ->paginate(20);

        return OrderResource::collection($orders);
    }

    public function show(#[CurrentUser('customer')] Customer $customer, string $number): OrderResource
    {
        return new OrderResource(
            $customer->orders()->where('number', $number)->with('items')->firstOrFail(),
        );
    }
}
