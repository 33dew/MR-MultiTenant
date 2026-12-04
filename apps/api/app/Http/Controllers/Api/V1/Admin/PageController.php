<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\PublishPageRequest;
use App\Http\Requests\Admin\SavePageRequest;
use App\Http\Resources\Admin\PageResource;
use App\Http\Resources\Admin\PageSummaryResource;
use App\Models\Store;
use App\Pages\Actions\DeletePage;
use App\Pages\Actions\PublishPage;
use App\Pages\Actions\SavePageDraft;
use App\Pages\Actions\UnpublishPage;
use App\Pages\PageChanged;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

final class PageController extends Controller
{
    public function index(Store $store): AnonymousResourceCollection
    {
        return PageSummaryResource::collection($store->pages()->orderBy('slug')->get());
    }

    public function show(Store $store, string $slug): PageResource
    {
        return new PageResource($store->pages()->where('slug', $slug)->firstOrFail());
    }

    /**
     * @throws PageChanged
     */
    public function update(SavePageRequest $request, Store $store, string $slug, SavePageDraft $saveDraft): JsonResponse
    {
        $page = $saveDraft($store, $slug, $request->title(), $request->pageData(), $request->version());

        if ($request->version() === 0) {
            return (new PageResource($page))->response()->setStatusCode(Response::HTTP_CREATED);
        }

        return (new PageResource($page))->response();
    }

    /**
     * @throws PageChanged
     */
    public function publish(PublishPageRequest $request, Store $store, string $slug, PublishPage $publishPage): PageResource
    {
        return new PageResource($publishPage($store, $slug, $request->version()));
    }

    public function unpublish(Store $store, string $slug, UnpublishPage $unpublishPage): PageResource
    {
        return new PageResource($unpublishPage($store, $slug));
    }

    public function destroy(Store $store, string $slug, DeletePage $deletePage): Response
    {
        $deletePage($store, $slug);

        return response()->noContent();
    }
}
