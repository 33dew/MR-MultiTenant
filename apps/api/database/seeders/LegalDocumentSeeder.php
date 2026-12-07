<?php

namespace Database\Seeders;

use App\Enums\LegalDocumentType;
use App\Legal\LegalCalendar;
use App\Models\Store;
use App\Stores\CurrentStore;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\File;

class LegalDocumentSeeder extends Seeder
{
    public function __construct(
        private readonly CurrentStore $currentStore,
        private readonly LegalCalendar $calendar,
    ) {}

    public function run(): void
    {
        Store::query()->with('domains')->orderBy('id')->each(function (Store $store): void {
            $this->currentStore->runAs($store, function () use ($store): void {
                foreach (LegalDocumentType::cases() as $type) {
                    if ($store->legalDocuments()->where('type', $type)->exists()) {
                        continue;
                    }

                    $store->legalDocuments()->create([
                        'type' => $type,
                        'version' => 1,
                        'title' => $type->title(),
                        'body' => self::template($type, $store),
                        'effective_from' => $this->calendar->today(),
                        'is_template' => true,
                    ]);
                }
            });
        });
    }

    public static function template(LegalDocumentType $type, Store $store): string
    {
        $domain = $store->domains->firstWhere('is_primary', true) ?? $store->domains->first();

        return strtr(File::get(__DIR__."/legal/{$type->value}.md"), [
            '{store}' => $store->name,
            '{domain}' => $domain === null ? '[UZUPEŁNIJ: adres sklepu]' : $domain->host,
        ]);
    }
}
