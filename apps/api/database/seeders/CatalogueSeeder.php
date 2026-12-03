<?php

namespace Database\Seeders;

use App\Enums\Currency;
use App\Enums\ProductStatus;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\Store;
use App\Stores\CurrentStore;
use App\Support\Money\Money;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class CatalogueSeeder extends Seeder
{
    public function __construct(private readonly CurrentStore $currentStore) {}

    public function run(): void
    {
        $stores = [];

        foreach (Store::query()->get() as $store) {
            $stores[$store->slug] = $store;
        }

        $categoryIds = [];

        foreach ($this->categories() as $storeSlug => $tree) {
            $categoryIds[$storeSlug] = $this->currentStore->runAs($stores[$storeSlug], fn (): array => $this->seedCategories($tree));
        }

        foreach ($this->products() as $data) {
            $this->seedProduct($data, $stores, $categoryIds);
        }
    }

    /**
     * @param  array<string, array{name: string, children?: array<string, string>}>  $tree
     * @return array<string, int>
     */
    private function seedCategories(array $tree): array
    {
        $ids = [];
        $position = 0;

        foreach ($tree as $slug => $node) {
            $parent = Category::query()->updateOrCreate(['slug' => $slug], ['name' => $node['name'], 'position' => $position++]);
            $ids[$slug] = $parent->id;
            $childPosition = 0;

            foreach ($node['children'] ?? [] as $childSlug => $childName) {
                $ids[$childSlug] = Category::query()->updateOrCreate(['slug' => $childSlug], [
                    'name' => $childName,
                    'parent_id' => $parent->id,
                    'position' => $childPosition++,
                ])->id;
            }
        }

        return $ids;
    }

    /**
     * @param  array{name: string, sku: string, price: int, stock: int|null, description: string, status?: ProductStatus, stores: array<string, list<string>>, hidden_in?: list<string>}  $data
     * @param  array<string, Store>  $stores
     * @param  array<string, array<string, int>>  $categoryIds
     */
    private function seedProduct(array $data, array $stores, array $categoryIds): void
    {
        $product = Product::query()->withTrashed()->firstOrNew(['sku' => $data['sku']]);
        $product->fill([
            'name' => $data['name'],
            'slug' => Str::slug($data['name']),
            'description' => $data['description'],
            'status' => $data['status'] ?? ProductStatus::Active,
            'price' => Money::of($data['price'], Currency::PLN),
            'stock_quantity' => $data['stock'],
        ]);
        $product->deleted_at = null;
        $product->save();

        $assignments = [];
        $categories = [];
        $position = 0;
        $imageStore = null;

        foreach ($data['stores'] as $storeSlug => $categorySlugs) {
            $store = $stores[$storeSlug];
            $imageStore ??= $store;
            $assignments[$store->id] = [
                'is_visible' => ! in_array($storeSlug, $data['hidden_in'] ?? [], true),
                'position' => $position++,
            ];

            foreach ($categorySlugs as $categorySlug) {
                $categories[] = $categoryIds[$storeSlug][$categorySlug];
            }
        }

        $product->stores()->sync($assignments);
        $product->categories()->sync($categories);

        $this->seedPlaceholderImage($product, $imageStore?->themeValue('accent'));
    }

    private function seedPlaceholderImage(Product $product, ?string $accent): void
    {
        $path = 'products/placeholders/'.Str::lower($product->sku).'.svg';
        Storage::disk(ProductImage::DISK)->put($path, $this->placeholderSvg($product->name, $accent ?? '#475569'));

        $product->images()->updateOrCreate(['path' => $path], ['alt' => $product->name, 'position' => 0]);
    }

    private function placeholderSvg(string $label, string $accent): string
    {
        $text = htmlspecialchars($label, ENT_XML1 | ENT_QUOTES);

        return <<<SVG
            <svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
              <rect width="800" height="800" fill="#f4f4f5"/>
              <circle cx="400" cy="340" r="170" fill="{$accent}" opacity="0.85"/>
              <text x="400" y="640" font-family="system-ui, sans-serif" font-size="34" text-anchor="middle" fill="#18181b">{$text}</text>
            </svg>
            SVG;
    }

    /** @return array<string, array<string, array{name: string, children?: array<string, string>}>> */
    private function categories(): array
    {
        return [
            'druk-3d' => [
                'figurki-i-modele' => ['name' => 'Figurki i modele', 'children' => [
                    'figurki-fantasy' => 'Fantasy',
                    'modele-architektoniczne' => 'Modele architektoniczne',
                ]],
                'dom-i-dekoracje' => ['name' => 'Dom i dekoracje', 'children' => [
                    'doniczki' => 'Doniczki',
                    'lampy' => 'Lampy i oświetlenie',
                ]],
                'organizery-i-biuro' => ['name' => 'Organizery i biuro'],
                'czesci-zamienne' => ['name' => 'Części zamienne'],
            ],
            'auto-gadzety' => [
                'uchwyty-na-telefon' => ['name' => 'Uchwyty na telefon'],
                'organizery-samochodowe' => ['name' => 'Organizery samochodowe'],
                'akcesoria-do-wnetrza' => ['name' => 'Akcesoria do wnętrza'],
                'breloki' => ['name' => 'Breloki i zawieszki'],
            ],
            'zabawki' => [
                'figurki-ruchome' => ['name' => 'Figurki ruchome'],
                'puzzle-3d' => ['name' => 'Puzzle 3D'],
                'gry-logiczne' => ['name' => 'Gry logiczne'],
                'pojazdy' => ['name' => 'Pojazdy'],
            ],
        ];
    }

    /** @return list<array{name: string, sku: string, price: int, stock: int|null, description: string, status?: ProductStatus, stores: array<string, list<string>>, hidden_in?: list<string>}> */
    private function products(): array
    {
        return [
            [
                'name' => 'Smok przegubowy Ognik',
                'sku' => 'DRUK-SMOK-01',
                'price' => 8900,
                'stock' => null,
                'description' => 'Ruchomy smok drukowany w jednym kawałku, bez montażu. Każdy segment porusza się niezależnie.',
                'stores' => ['druk-3d' => ['figurki-fantasy'], 'zabawki' => ['figurki-ruchome']],
            ],
            [
                'name' => 'Ośmiornica fidget przegubowa',
                'sku' => 'ZAB-OSM-FID',
                'price' => 3900,
                'stock' => 35,
                'description' => 'Mała ośmiornica z ruchomymi mackami, idealna do rąk podczas nauki i pracy.',
                'stores' => ['zabawki' => ['figurki-ruchome'], 'druk-3d' => ['figurki-fantasy']],
            ],
            [
                'name' => 'Model kamienicy krakowskiej 1:200',
                'sku' => 'DRUK-MOD-KAM',
                'price' => 15900,
                'stock' => null,
                'description' => 'Szczegółowy model kamienicy z Rynku Głównego, drukowany w żywicy i ręcznie wykańczany.',
                'stores' => ['druk-3d' => ['modele-architektoniczne']],
            ],
            [
                'name' => 'Puzzle 3D Zamek w Malborku',
                'sku' => 'ZAB-PUZ-MAL',
                'price' => 11900,
                'stock' => 10,
                'description' => 'Ponad 120 elementów łączonych na wcisk. Po złożeniu model ma 30 cm długości.',
                'stores' => ['zabawki' => ['puzzle-3d'], 'druk-3d' => ['modele-architektoniczne']],
            ],
            [
                'name' => 'Doniczka geometryczna Hex 12 cm',
                'sku' => 'DRUK-DON-HEX12',
                'price' => 4900,
                'stock' => 25,
                'description' => 'Sześciokątna doniczka z podstawką i otworem odpływowym, drukowana z PETG.',
                'stores' => ['druk-3d' => ['doniczki']],
            ],
            [
                'name' => 'Lampka Księżyc 15 cm',
                'sku' => 'DRUK-LAMPA-KS15',
                'price' => 12900,
                'stock' => 8,
                'description' => 'Lampka z realistyczną fakturą powierzchni Księżyca, ładowana przez USB-C, trzy barwy światła.',
                'stores' => ['druk-3d' => ['lampy'], 'zabawki' => []],
                'hidden_in' => ['zabawki'],
            ],
            [
                'name' => 'Wazon spiralny Vortex',
                'sku' => 'DRUK-WAZ-VOR',
                'price' => 7900,
                'stock' => null,
                'description' => 'Wazon drukowany w trybie spiralnym z jednej, nieprzerwanej ścieżki filamentu.',
                'status' => ProductStatus::Draft,
                'stores' => ['druk-3d' => ['dom-i-dekoracje']],
            ],
            [
                'name' => 'Organizer na biurko modułowy',
                'sku' => 'DRUK-ORG-BIU',
                'price' => 6900,
                'stock' => 14,
                'description' => 'Zestaw czterech łączonych modułów na długopisy, karteczki i drobiazgi.',
                'stores' => ['druk-3d' => ['organizery-i-biuro']],
            ],
            [
                'name' => 'Uchwyt na słuchawki pod blat',
                'sku' => 'DRUK-UCH-SLU',
                'price' => 3900,
                'stock' => 30,
                'description' => 'Wsuwany pod blat uchwyt na słuchawki nauszne, montaż bez wiercenia.',
                'stores' => ['druk-3d' => ['organizery-i-biuro']],
            ],
            [
                'name' => 'Zębatka zamienna do robota kuchennego',
                'sku' => 'DRUK-CZ-ZEB',
                'price' => 2900,
                'stock' => null,
                'description' => 'Drukowana na zamówienie zębatka z nylonu. Wymiary dopasowujemy do przesłanego modelu.',
                'stores' => ['druk-3d' => ['czesci-zamienne']],
            ],
            [
                'name' => 'Uchwyt na telefon do kratki wentylacyjnej',
                'sku' => 'AUTO-UCH-KRAT',
                'price' => 4500,
                'stock' => 40,
                'description' => 'Uniwersalny uchwyt z regulowanym ramieniem, pasuje do telefonów od 4,7 do 6,9 cala.',
                'stores' => ['auto-gadzety' => ['uchwyty-na-telefon'], 'druk-3d' => ['organizery-i-biuro']],
            ],
            [
                'name' => 'Uchwyt MagSafe na deskę rozdzielczą',
                'sku' => 'AUTO-UCH-MAG',
                'price' => 7900,
                'stock' => 12,
                'description' => 'Magnetyczny uchwyt z przegubem kulowym, mocowany taśmą 3M do deski rozdzielczej.',
                'stores' => ['auto-gadzety' => ['uchwyty-na-telefon']],
            ],
            [
                'name' => 'Organizer między fotele',
                'sku' => 'AUTO-ORG-FOT',
                'price' => 8900,
                'stock' => 6,
                'description' => 'Wypełnia szczelinę między fotelem a konsolą i mieści telefon, klucze oraz monety.',
                'stores' => ['auto-gadzety' => ['organizery-samochodowe']],
            ],
            [
                'name' => 'Haczyki na torby za zagłówek, 2 szt.',
                'sku' => 'AUTO-HAK-ZAG',
                'price' => 2500,
                'stock' => 60,
                'description' => 'Para haczyków zakładanych na pręty zagłówka, udźwig do 6 kg każdy.',
                'stores' => ['auto-gadzety' => ['organizery-samochodowe']],
            ],
            [
                'name' => 'Uchwyt na kubek do drzwi',
                'sku' => 'AUTO-UCH-KUB',
                'price' => 3500,
                'stock' => 0,
                'description' => 'Wsuwany w kieszeń drzwi uchwyt na kubek termiczny lub butelkę 0,5 l.',
                'stores' => ['auto-gadzety' => ['akcesoria-do-wnetrza']],
            ],
            [
                'name' => 'Brelok z tablicą rejestracyjną',
                'sku' => 'AUTO-BRE-TAB',
                'price' => 2900,
                'stock' => null,
                'description' => 'Personalizowany brelok w kształcie tablicy rejestracyjnej z Twoim numerem.',
                'stores' => ['auto-gadzety' => ['breloki']],
            ],
            [
                'name' => 'Model auta rajdowego na deskę',
                'sku' => 'AUTO-MOD-RAJ',
                'price' => 5500,
                'stock' => 7,
                'description' => 'Miniatura auta rajdowego w skali 1:43 z podstawką samoprzylepną.',
                'stores' => ['auto-gadzety' => ['akcesoria-do-wnetrza'], 'zabawki' => ['pojazdy']],
            ],
            [
                'name' => 'Labirynt kulkowy w kostce',
                'sku' => 'ZAB-LAB-KUL',
                'price' => 5900,
                'stock' => 18,
                'description' => 'Przezroczysta kostka z trójwymiarowym labiryntem i stalową kulką w środku.',
                'stores' => ['zabawki' => ['gry-logiczne']],
            ],
            [
                'name' => 'Wieża Hanoi',
                'sku' => 'ZAB-WIE-HAN',
                'price' => 4900,
                'stock' => 9,
                'description' => 'Klasyczna łamigłówka z siedmioma krążkami w kolorach tęczy.',
                'stores' => ['zabawki' => ['gry-logiczne']],
            ],
            [
                'name' => 'Wyścigówka na gumkę',
                'sku' => 'ZAB-WYS-GUM',
                'price' => 3400,
                'stock' => 22,
                'description' => 'Samochodzik napędzany gumką recepturką, przejeżdża do 8 metrów.',
                'stores' => ['zabawki' => ['pojazdy']],
            ],
            [
                'name' => 'Wywrotka z ruchomą paką',
                'sku' => 'ZAB-CIE-WYW',
                'price' => 6900,
                'stock' => null,
                'description' => 'Ciężarówka z podnoszoną paką i obracającymi się kołami, bez elementów metalowych.',
                'stores' => ['zabawki' => ['pojazdy']],
            ],
        ];
    }
}
