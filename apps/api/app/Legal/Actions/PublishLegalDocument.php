<?php

namespace App\Legal\Actions;

use App\Enums\LegalDocumentType;
use App\Legal\LegalCalendar;
use App\Legal\LegalDocumentChanged;
use App\Legal\LegalDocuments;
use App\Models\LegalDocument;
use App\Models\Store;
use App\Support\AdvisoryLock;
use App\Support\Validation\ValidationMessage;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final readonly class PublishLegalDocument
{
    public function __construct(
        private LegalDocuments $documents,
        private LegalCalendar $calendar,
    ) {}

    /**
     * @param  int<0, max>  $expectedVersion
     *
     * @throws LegalDocumentChanged
     */
    public function __invoke(
        Store $store,
        LegalDocumentType $type,
        string $title,
        string $body,
        CarbonImmutable $effectiveFrom,
        int $expectedVersion,
    ): LegalDocument {
        return DB::transaction(function () use ($store, $type, $title, $body, $effectiveFrom, $expectedVersion): LegalDocument {
            AdvisoryLock::forTransaction("legal_documents:{$store->id}:{$type->value}");

            $latest = $this->documents->latest($store, $type);
            $latestVersion = $latest === null ? 0 : $latest->version;

            if ($latestVersion !== $expectedVersion) {
                throw LegalDocumentChanged::sinceVersion($expectedVersion, $latestVersion);
            }

            $this->ensureEffectiveDate($effectiveFrom, $latest);

            return $store->legalDocuments()->create([
                'type' => $type,
                'version' => $latestVersion + 1,
                'title' => $title,
                'body' => $body,
                'effective_from' => $effectiveFrom,
                'is_template' => false,
            ]);
        });
    }

    private function ensureEffectiveDate(CarbonImmutable $effectiveFrom, ?LegalDocument $latest): void
    {
        $earliest = $this->calendar->today();

        if ($latest !== null && $latest->effective_from->greaterThan($earliest)) {
            $earliest = $latest->effective_from;
        }

        if ($effectiveFrom->lessThan($earliest)) {
            throw ValidationException::withMessages([
                'effective_from' => ValidationMessage::for('after_or_equal', 'effective_from', ['date' => $earliest->format('d.m.Y')]),
            ]);
        }
    }
}
