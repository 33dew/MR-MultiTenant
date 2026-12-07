<?php

use App\Enums\LegalDocumentType;
use App\Models\LegalDocument;
use App\Models\Store;
use Database\Seeders\LegalDocumentSeeder;

use function Pest\Laravel\seed;

it('seeds every document as a template filled with the store data, once', function () {
    $store = Store::factory()->withDomain('zabawki.test')->create(['name' => 'Zabawki']);

    seed(LegalDocumentSeeder::class);
    seed(LegalDocumentSeeder::class);

    $documents = LegalDocument::query()->withoutGlobalScopes()->whereBelongsTo($store)->get();
    $terms = $documents->firstWhere('type', LegalDocumentType::Terms);

    expect($documents)->toHaveCount(count(LegalDocumentType::cases()))
        ->and($documents->every(fn (LegalDocument $document): bool => $document->is_template && $document->version === 1))->toBeTrue()
        ->and($terms?->body)->toContain('Sklep internetowy Zabawki, dostępny pod adresem zabawki.test')
        ->and($terms?->body)->not->toContain('{store}');
});
