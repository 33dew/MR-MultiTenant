<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\ListPublishedMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use App\Stores\CurrentStore;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class MediaController extends Controller
{
    public function index(ListPublishedMediaRequest $request, CurrentStore $currentStore): AnonymousResourceCollection
    {
        $media = Media::query()
            ->whereKey($request->ids())
            ->ready()
            ->publishedIn($currentStore->require())
            ->orderBy('id')
            ->get();

        return MediaResource::collection($media);
    }
}
