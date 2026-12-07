<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ListOrdersRequest;
use App\Http\Requests\Admin\UpdateOrderStatusRequest;
use App\Http\Resources\Admin\OrderResource;
use App\Models\Order;
use App\Orders\Actions\ChangeOrderStatus;
use App\Orders\InvalidOrderTransition;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class OrderController extends Controller
{
    public function index(ListOrdersRequest $request): AnonymousResourceCollection
    {
        $query = Order::query()->with(['store', 'customer'])->withCount('items');
        $status = $request->status();
        $from = $request->dateFrom();
        $to = $request->dateTo();
        $search = $request->search();
        $customerId = $request->customerId();

        if ($status !== null) {
            $query->where('status', $status);
        }

        if ($from !== null) {
            $query->where('placed_at', '>=', $from);
        }

        if ($to !== null) {
            $query->where('placed_at', '<=', $to);
        }

        if ($customerId !== null) {
            $query->where('customer_id', $customerId);
        }

        if ($search !== null) {
            $pattern = '%'.addcslashes($search, '\\%_').'%';
            $query->where(fn (Builder $query) => $query->whereLike('number', $pattern)->orWhereLike('email', $pattern));
        }

        $orders = $query
            ->latest('placed_at')
            ->orderByDesc('id')
            ->paginate($request->perPage())
            ->withQueryString();

        return OrderResource::collection($orders);
    }

    public function show(Order $order): OrderResource
    {
        return new OrderResource($order->load(['store', 'customer', 'items', 'acceptedTerms', 'acceptedPrivacy']));
    }

    /**
     * @throws InvalidOrderTransition
     */
    public function updateStatus(UpdateOrderStatusRequest $request, Order $order, ChangeOrderStatus $changeStatus): OrderResource
    {
        $order = $changeStatus($order, $request->status());

        return new OrderResource($order->load(['store', 'customer', 'items', 'acceptedTerms', 'acceptedPrivacy']));
    }
}
