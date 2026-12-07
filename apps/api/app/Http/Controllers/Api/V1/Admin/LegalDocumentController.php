<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\LegalDocumentType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\PreviewLegalDocumentRequest;
use App\Http\Requests\Admin\PublishLegalDocumentRequest;
use App\Http\Resources\Admin\LegalDocumentHistoryResource;
use App\Http\Resources\Admin\LegalDocumentResource;
use App\Http\Resources\Admin\LegalDocumentStatusResource;
use App\Legal\Actions\PublishLegalDocument;
use App\Legal\LegalDocumentChanged;
use App\Legal\LegalDocuments;
use App\Legal\LegalDocumentStatus;
use App\Legal\LegalMarkdown;
use App\Models\Store;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

final class LegalDocumentController extends Controller
{
    public function __construct(private readonly LegalDocuments $documents) {}

    public function index(Store $store): AnonymousResourceCollection
    {
        return LegalDocumentStatusResource::collection(array_map(
            fn (LegalDocumentType $type): LegalDocumentStatus => new LegalDocumentStatus(
                $type,
                $this->documents->current($store, $type),
                $this->documents->upcoming($store, $type),
            ),
            LegalDocumentType::cases(),
        ));
    }

    public function show(Store $store, LegalDocumentType $type): LegalDocumentHistoryResource
    {
        return new LegalDocumentHistoryResource(new LegalDocumentStatus(
            $type,
            $this->documents->current($store, $type),
            $this->documents->upcoming($store, $type),
            array_values($this->documents->history($store, $type)->all()),
        ));
    }

    public function version(Store $store, LegalDocumentType $type, int $version): LegalDocumentResource
    {
        return new LegalDocumentResource(
            $store->legalDocuments()->where('type', $type)->where('version', $version)->firstOrFail(),
        );
    }

    /**
     * @throws LegalDocumentChanged
     */
    public function store(PublishLegalDocumentRequest $request, Store $store, LegalDocumentType $type, PublishLegalDocument $publish): JsonResponse
    {
        $document = $publish($store, $type, $request->title(), $request->body(), $request->effectiveFrom(), $request->version());

        return (new LegalDocumentResource($document))->response()->setStatusCode(Response::HTTP_CREATED);
    }

    /**
     * @return array{html: string}
     */
    public function preview(PreviewLegalDocumentRequest $request): array
    {
        return ['html' => LegalMarkdown::toHtml($request->body())];
    }
}
