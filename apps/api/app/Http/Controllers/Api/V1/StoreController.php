<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\StoreResource;
use App\Stores\CurrentStore;

final class StoreController extends Controller
{
    public function show(CurrentStore $currentStore): StoreResource
    {
        return new StoreResource($currentStore->require()->loadMissing(['domains', 'seoSettings.ogImage']));
    }
}
