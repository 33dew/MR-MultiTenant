<?php

namespace App\Legal;

use App\Enums\LegalDocumentType;
use App\Models\LegalDocument;
use App\Models\Store;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Query\Builder as QueryBuilder;

final readonly class LegalDocuments
{
    public function __construct(private LegalCalendar $calendar) {}

    public function current(Store $store, LegalDocumentType $type): ?LegalDocument
    {
        return $this->ofType($store, $type)->effectiveOn($this->calendar->today())->first();
    }

    public function upcoming(Store $store, LegalDocumentType $type): ?LegalDocument
    {
        return LegalDocument::query()
            ->whereBelongsTo($store)
            ->where('type', $type)
            ->upcomingAfter($this->calendar->today())
            ->orderBy('effective_from')
            ->orderByDesc('version')
            ->first();
    }

    public function latest(Store $store, LegalDocumentType $type): ?LegalDocument
    {
        return $this->ofType($store, $type)->first();
    }

    /** @return Collection<int, LegalDocument> */
    public function allCurrent(Store $store): Collection
    {
        $today = $this->calendar->today()->toDateString();

        return LegalDocument::query()
            ->whereBelongsTo($store)
            ->where('version', '=', fn (QueryBuilder $query) => $query
                ->selectRaw('max(newer.version)')
                ->from('legal_documents as newer')
                ->whereColumn('newer.store_id', 'legal_documents.store_id')
                ->whereColumn('newer.type', 'legal_documents.type')
                ->whereDate('newer.effective_from', '<=', $today))
            ->get()
            ->sortBy(fn (LegalDocument $document): int => self::position($document->type))
            ->values();
    }

    /** @return Collection<int, LegalDocument> */
    public function history(Store $store, LegalDocumentType $type): Collection
    {
        return $this->ofType($store, $type)->get();
    }

    public static function position(LegalDocumentType $type): int
    {
        $position = array_search($type, LegalDocumentType::cases(), true);

        return $position === false ? PHP_INT_MAX : $position;
    }

    /** @return Builder<LegalDocument> */
    private function ofType(Store $store, LegalDocumentType $type): Builder
    {
        return LegalDocument::query()
            ->whereBelongsTo($store)
            ->where('type', $type)
            ->orderByDesc('version');
    }
}
