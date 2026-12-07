<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CreateStoreRequest;
use App\Http\Requests\Admin\UpdateStoreRequest;
use App\Http\Resources\Admin\StoreResource;
use App\Models\Store;
use App\Stores\Actions\DeleteStore;
use App\Stores\Actions\SaveStore;
use App\Stores\PrimaryStoreRequired;
use App\Stores\StoreHasOrders;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

final class StoreController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $stores = Store::query()
            ->with(['domains', 'seoSettings'])
            ->orderByDesc('is_primary')
            ->orderBy('name')
            ->get();

        return StoreResource::collection($stores);
    }

    /**
     * @throws PrimaryStoreRequired
     */
    public function store(CreateStoreRequest $request, SaveStore $saveStore): JsonResponse
    {
        return (new StoreResource($saveStore(new Store, $request->storeAttributes(), $request->domains())))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function show(Store $store): StoreResource
    {
        return new StoreResource($store->load(['domains', 'seoSettings']));
    }

    /**
     * @throws PrimaryStoreRequired
     * @throws StoreHasOrders
     */
    public function update(UpdateStoreRequest $request, Store $store, SaveStore $saveStore): StoreResource
    {
        return new StoreResource($saveStore($store, $request->storeAttributes(), $request->domains()));
    }

    /**
     * @throws PrimaryStoreRequired
     * @throws StoreHasOrders
     */
    public function destroy(Store $store, DeleteStore $deleteStore): Response
    {
        $deleteStore($store);

        return response()->noContent();
    }
}
