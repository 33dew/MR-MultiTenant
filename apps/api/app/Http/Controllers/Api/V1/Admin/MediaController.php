<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ListMediaRequest;
use App\Http\Requests\Admin\UpdateMediaRequest;
use App\Http\Requests\Admin\UploadMediaRequest;
use App\Http\Resources\Admin\MediaResource;
use App\Media\Actions\DeleteMedia;
use App\Media\Actions\RetryMediaProcessing;
use App\Media\Actions\UploadMedia;
use App\Media\MediaInUse;
use App\Media\MediaNotFailed;
use App\Models\Media;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

final class MediaController extends Controller
{
    public function index(ListMediaRequest $request): AnonymousResourceCollection
    {
        $query = Media::query();
        $search = $request->search();
        $ids = $request->ids();

        if ($search !== null) {
            $query->search($search);
        }

        if ($ids !== null) {
            $query->whereKey($ids);
        }

        return MediaResource::collection(
            $query->latest()->orderByDesc('id')->paginate($request->perPage())->withQueryString(),
        );
    }

    public function store(UploadMediaRequest $request, UploadMedia $upload): JsonResponse
    {
        return MediaResource::collection($upload($request->uploadedFiles()))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function show(Media $media): MediaResource
    {
        return new MediaResource($media);
    }

    public function update(UpdateMediaRequest $request, Media $media): MediaResource
    {
        $media->fill($request->mediaAttributes())->save();

        return new MediaResource($media);
    }

    /** @throws MediaNotFailed */
    public function retry(Media $media, RetryMediaProcessing $retry): MediaResource
    {
        return new MediaResource($retry($media));
    }

    /**
     * @throws MediaInUse
     */
    public function destroy(Media $media, DeleteMedia $delete): Response
    {
        $delete($media);

        return response()->noContent();
    }
}
