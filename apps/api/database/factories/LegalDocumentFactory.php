<?php

namespace Database\Factories;

use App\Enums\LegalDocumentType;
use App\Models\LegalDocument;
use App\Models\Store;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<LegalDocument> */
class LegalDocumentFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'store_id' => Store::factory(),
            'type' => LegalDocumentType::Terms,
            'version' => 1,
            'title' => 'Regulamin sklepu',
            'body' => "## § 1. Postanowienia ogólne\n\n".fake()->paragraph(),
            'effective_from' => CarbonImmutable::now('Europe/Warsaw')->subMonth()->startOfDay(),
            'is_template' => false,
        ];
    }

    public function ofType(LegalDocumentType $type): static
    {
        return $this->state(['type' => $type, 'title' => $type->title()]);
    }

    public function version(int $version, CarbonImmutable $effectiveFrom): static
    {
        return $this->state(['version' => $version, 'effective_from' => $effectiveFrom]);
    }
}
