<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\LegalDocumentType;
use App\Http\Controllers\Controller;
use App\Http\Resources\LegalDocumentSummaryResource;
use App\Http\Resources\LegalPageResource;
use App\Legal\LegalDocuments;
use App\Legal\LegalPage;
use App\Models\LegalDocument;
use App\Stores\CurrentStore;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class LegalDocumentController extends Controller
{
    public function __construct(
        private readonly LegalDocuments $documents,
        private readonly CurrentStore $currentStore,
    ) {}

    public function index(): AnonymousResourceCollection
    {
        return LegalDocumentSummaryResource::collection($this->documents->allCurrent($this->currentStore->require()));
    }

    /**
     * @throws ModelNotFoundException
     */
    public function show(LegalDocumentType $type): LegalPageResource
    {
        $store = $this->currentStore->require();
        $current = $this->documents->current($store, $type)
            ?? throw (new ModelNotFoundException)->setModel(LegalDocument::class);

        return new LegalPageResource(new LegalPage($current, $this->documents->upcoming($store, $type)));
    }
}
