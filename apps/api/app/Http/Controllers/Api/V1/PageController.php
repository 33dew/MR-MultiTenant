<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\PageResource;
use App\Pages\PublishedPages;
use App\Stores\CurrentStore;
use Illuminate\Http\Response;

final class PageController extends Controller
{
    public function show(string $slug, CurrentStore $currentStore, PublishedPages $pages): PageResource
    {
        $page = $pages->find($currentStore->require(), $slug);

        abort_if($page === null, Response::HTTP_NOT_FOUND, 'Page not found.');

        return new PageResource($page);
    }
}
