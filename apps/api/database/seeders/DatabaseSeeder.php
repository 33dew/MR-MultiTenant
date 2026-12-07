<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(StoreSeeder::class);

        if (! app()->isProduction()) {
            $this->call([MediaSeeder::class, CatalogueSeeder::class, PageSeeder::class, LegalDocumentSeeder::class, NewsletterSeeder::class, AdminSeeder::class, CustomerSeeder::class, OrderSeeder::class]);
        }
    }
}
