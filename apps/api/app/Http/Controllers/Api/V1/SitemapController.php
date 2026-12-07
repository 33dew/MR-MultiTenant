<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\CatalogueMapResource;
use App\Http\Resources\MappedProductResource;
use App\Models\Store;
use App\Seo\CatalogueMapper;
use App\Stores\CurrentStore;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

final class SitemapController extends Controller
{
    public function __construct(
        private readonly CurrentStore $currentStore,
        private readonly CatalogueMapper $mapper,
    ) {}

    /**
     * @throws NotFoundHttpException
     */
    public function show(): CatalogueMapResource
    {
        return new CatalogueMapResource($this->mapper->for($this->indexableStore()));
    }

    /**
     * @throws NotFoundHttpException
     */
    public function products(int $page): AnonymousResourceCollection
    {
        $store = $this->indexableStore();
        $map = $this->mapper->for($store);

        if (! $map->hasPage($page)) {
            throw new NotFoundHttpException;
        }

        return MappedProductResource::collection($this->mapper->products($store, $map, $page));
    }

    private function indexableStore(): Store
    {
        $store = $this->currentStore->require();

        if (! $store->isIndexable()) {
            throw new NotFoundHttpException;
        }

        return $store;
    }
}
