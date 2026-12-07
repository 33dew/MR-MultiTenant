<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateStoreSeoRequest;
use App\Http\Resources\StoreSeoResource;
use App\Models\Store;
use App\Models\StoreSeoSettings;
use App\Support\AdvisoryLock;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

final class StoreSeoController extends Controller
{
    public function show(Store $store): StoreSeoResource
    {
        return new StoreSeoResource($store->seoSettings()->with('ogImage')->firstOrNew());
    }

    public function update(UpdateStoreSeoRequest $request, Store $store): JsonResponse
    {
        $settings = DB::transaction(function () use ($request, $store): StoreSeoSettings {
            AdvisoryLock::forTransaction("store_seo_settings:{$store->id}");
            $settings = $store->seoSettings()->firstOrNew();
            $settings->fill($request->settings())->save();

            return $settings->load('ogImage');
        });

        return (new StoreSeoResource($settings))->response()->setStatusCode(Response::HTTP_OK);
    }
}
