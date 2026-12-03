<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CreateStoreRequest;
use App\Http\Requests\Admin\UpdateStoreRequest;
use App\Http\Resources\Admin\StoreResource;
use App\Models\Store;
use App\Stores\Actions\DeleteStore;
use App\Stores\Actions\SaveStore;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

final class StoreController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $stores = Store::query()
            ->with('domains')
            ->orderByDesc('is_primary')
            ->orderBy('name')
            ->get();

        return StoreResource::collection($stores);
    }

    public function store(CreateStoreRequest $request, SaveStore $saveStore): StoreResource
    {
        return new StoreResource($saveStore(new Store, $request->storeAttributes(), $request->domains()));
    }

    public function show(Store $store): StoreResource
    {
        return new StoreResource($store->load('domains'));
    }

    public function update(UpdateStoreRequest $request, Store $store, SaveStore $saveStore): StoreResource
    {
        return new StoreResource($saveStore($store, $request->storeAttributes(), $request->domains()));
    }

    public function destroy(Store $store, DeleteStore $deleteStore): Response
    {
        $deleteStore($store);

        return response()->noContent();
    }
}
