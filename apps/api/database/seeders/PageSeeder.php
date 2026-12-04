<?php

namespace Database\Seeders;

use App\Enums\PageBlockType;
use App\Models\Store;
use App\Models\StorePage;
use App\Pages\PageData;
use App\Pages\PublishedPages;
use App\Stores\CurrentStore;
use Illuminate\Database\Seeder;

class PageSeeder extends Seeder
{
    public function __construct(
        private readonly CurrentStore $currentStore,
        private readonly PublishedPages $publishedPages,
    ) {}

    public function run(): void
    {
        foreach ($this->homePages() as $storeSlug => $blocks) {
            $store = Store::query()->where('slug', $storeSlug)->first();

            if ($store === null) {
                continue;
            }

            $this->currentStore->runAs($store, function () use ($store, $blocks): void {
                if ($store->pages()->withTrashed()->where('slug', StorePage::HOME)->exists()) {
                    return;
                }

                $data = new PageData($this->withIds($blocks));
                $page = $store->pages()->make(['slug' => StorePage::HOME, 'title' => 'Strona główna', 'draft' => $data]);
                $page->publishDraft();
                $page->save();
                $this->publishedPages->invalidate($store->id, StorePage::HOME);
            });
        }
    }

    /**
     * @param  list<array{type: PageBlockType, props: array<string, mixed>}>  $blocks
     * @return list<array{type: string, props: array<string, mixed>}>
     */
    private function withIds(array $blocks): array
    {
        $blocksWithIds = [];

        foreach ($blocks as $index => $block) {
            $type = $block['type']->value;
            $blocksWithIds[] = ['type' => $type, 'props' => ['id' => "{$type}-home-".($index + 1), ...$block['props']]];
        }

        return $blocksWithIds;
    }

    /** @return array<string, list<array{type: PageBlockType, props: array<string, mixed>}>> */
    private function homePages(): array
    {
        return [
            'druk-3d' => [
                ['type' => PageBlockType::Hero, 'props' => [
                    'eyebrow' => 'Sklep z wydrukami 3D',
                    'title' => 'Figurki, doniczki, organizery i części. Drukowane warstwa po warstwie.',
                    'lead' => 'Część rzeczy leży na półce i wychodzi od ręki. Resztę drukujemy dopiero, gdy zamówisz — przy cenie zawsze widać, który to przypadek i ile potrwa.',
                    'primaryLabel' => 'Przeglądaj produkty',
                    'primaryHref' => '/katalog',
                    'secondaryLabel' => 'Jak działa druk na zamówienie',
                    'secondaryHref' => '#na-zamowienie',
                    'imageAlt' => '',
                    'tone' => 'light',
                ]],
                ['type' => PageBlockType::UspBar, 'props' => [
                    'items' => [
                        ['title' => 'W magazynie', 'text' => 'Wysyłamy od ręki.'],
                        ['title' => 'Na zamówienie', 'text' => 'Drukujemy po opłaceniu. Czas podany przy produkcie.'],
                        ['title' => 'Brak', 'text' => 'Chwilowo niedostępny, nie da się dodać do koszyka.'],
                    ],
                ]],
                ['type' => PageBlockType::ProductGrid, 'props' => [
                    'title' => 'Teraz na półce',
                    'source' => 'manual',
                    'category' => '',
                    'products' => [
                        ['product' => 'doniczka-geometryczna-hex-12-cm'],
                        ['product' => 'smok-przegubowy-ognik'],
                        ['product' => 'lampka-ksiezyc-15-cm'],
                        ['product' => 'organizer-na-biurko-modulowy'],
                    ],
                    'limit' => 4,
                    'linkLabel' => 'Wszystkie',
                    'linkHref' => '/katalog',
                ]],
                ['type' => PageBlockType::CategoryTiles, 'props' => [
                    'title' => 'Kategorie',
                    'items' => [
                        ['category' => 'figurki-i-modele', 'description' => 'Smoki i zwierzęta przegubowe · Popiersia · Modele architektury'],
                        ['category' => 'dom-i-dekoracje', 'description' => 'Doniczki · Lampki · Wieszaki · Podstawki i tace'],
                        ['category' => 'organizery-i-biuro', 'description' => 'Organizery modułowe · Uchwyty na słuchawki · Pudełka'],
                        ['category' => 'czesci-zamienne', 'description' => 'AGD · Meble i okucia · Rolety i zasłony · Zaślepki i klipsy'],
                    ],
                    'linkLabel' => 'Wszystkie produkty',
                    'linkHref' => '/katalog',
                ]],
                ['type' => PageBlockType::ProductGrid, 'props' => [
                    'title' => 'Nowe w sklepie',
                    'source' => 'newest',
                    'category' => '',
                    'products' => [],
                    'limit' => 8,
                    'linkLabel' => 'Zobacz wszystkie nowości',
                    'linkHref' => '/katalog?sort=newest',
                ]],
                ['type' => PageBlockType::MadeToOrder, 'props' => [
                    'eyebrow' => 'Druk na zamówienie',
                    'title' => 'Nie trzymamy wszystkiego na półce. Drukujemy dla Ciebie.',
                    'text' => 'Przy produktach „na zamówienie” podajemy czas, w którym wyślemy paczkę. Liczymy go od zaksięgowania płatności, w dni robocze. Masz w koszyku rzeczy z magazynu i na zamówienie? Wysyłamy wszystko w jednej paczce, gdy ostatni wydruk będzie gotowy.',
                    'steps' => [
                        ['label' => '01 · zamówienie', 'title' => 'Płacisz', 'text' => 'Zamówienie dostaje status „Opłacone” i trafia do kolejki drukarek.'],
                        ['label' => '02 · druk', 'title' => 'Drukujemy', 'text' => 'Status „W realizacji”. Czas zależy od wielkości modelu — jest podany przy cenie.'],
                        ['label' => '03 · kontrola', 'title' => 'Sprawdzamy', 'text' => 'Usuwamy podpory, sprawdzamy wymiary i pasowanie części.'],
                        ['label' => '04 · wysyłka', 'title' => 'Wysyłamy', 'text' => 'Status „Wysłane” i numer przesyłki w e-mailu oraz w koncie.'],
                    ],
                ]],
                ['type' => PageBlockType::Banner, 'props' => [
                    'eyebrow' => 'Części zamienne',
                    'title' => 'Pękło pokrętło? Zgubił się klips?',
                    'text' => 'Szukaj po nazwie urządzenia, producencie albo numerze części z instrukcji.',
                    'ctaLabel' => 'Zobacz części zamienne',
                    'ctaHref' => '/c/czesci-zamienne',
                    'tone' => 'soft',
                ]],
            ],
            'auto-gadzety' => [
                ['type' => PageBlockType::Hero, 'props' => [
                    'eyebrow' => 'Akcesoria do auta · drukowane w 3D',
                    'title' => 'Uchwyty i organizery, które pasują do Twojego auta.',
                    'lead' => 'Każdy produkt ma podane wymiary mocowania. Sprawdź je w aucie, zanim zamówisz — przy kratce nawiewu liczy się każdy milimetr.',
                    'primaryLabel' => 'Wybierz miejsce w aucie',
                    'primaryHref' => '#gdzie-w-aucie',
                    'secondaryLabel' => 'Jak zmierzyć kratkę',
                    'secondaryHref' => '#zmierz-kratke-nawiewu',
                    'imageAlt' => 'Uchwyt na kratce nawiewu z telefonem, wnętrze auta nocą',
                    'tone' => 'dark',
                ]],
                ['type' => PageBlockType::CategoryTiles, 'props' => [
                    'title' => 'Gdzie w aucie?',
                    'items' => [
                        ['category' => 'uchwyty-na-telefon', 'description' => 'Uchwyty na kratkę i deskę rozdzielczą'],
                        ['category' => 'organizery-samochodowe', 'description' => 'Organizery, wkłady, haczyki'],
                        ['category' => 'akcesoria-do-wnetrza', 'description' => 'Kubki, podstawki, drobiazgi do kabiny'],
                        ['category' => 'breloki', 'description' => 'Breloki i zawieszki'],
                    ],
                    'linkLabel' => '',
                    'linkHref' => '',
                ]],
                ['type' => PageBlockType::ProductGrid, 'props' => [
                    'title' => 'Najnowsze',
                    'source' => 'newest',
                    'category' => '',
                    'products' => [],
                    'limit' => 6,
                    'linkLabel' => 'Wszystkie produkty',
                    'linkHref' => '/katalog',
                ]],
                ['type' => PageBlockType::TextImage, 'props' => [
                    'eyebrow' => 'Zanim zamówisz',
                    'title' => 'Zmierz kratkę nawiewu',
                    'text' => 'Potrzebujesz linijki albo suwmiarki. Porównaj wynik z wymiarami w specyfikacji produktu.',
                    'imageAlt' => 'Schemat kratki nawiewu z zaznaczonymi wymiarami A, B i C',
                    'imageSide' => 'right',
                    'items' => [
                        ['label' => 'A', 'title' => 'Grubość lameli', 'text' => 'Zmierz pojedynczą listwę kratki. Zwykle 1–3 mm.'],
                        ['label' => 'B', 'title' => 'Odstęp między lamelami', 'text' => 'Tu wchodzi zaczep. Minimum 6 mm.'],
                        ['label' => 'C', 'title' => 'Szerokość telefonu w etui', 'text' => 'Mierz razem z etui. 64–88 mm dla uchwytu na kratkę.'],
                    ],
                ]],
            ],
            'zabawki' => [
                ['type' => PageBlockType::Hero, 'props' => [
                    'eyebrow' => '',
                    'title' => 'zabawki, które się zginają, składają i kombinują.',
                    'lead' => '',
                    'primaryLabel' => 'wszystkie zabawki',
                    'primaryHref' => '/katalog',
                    'secondaryLabel' => 'wybierz wiek',
                    'secondaryHref' => '#dla-kogo',
                    'imageAlt' => 'Smok przegubowy wygięty w literę S, obok dziecięca dłoń',
                    'tone' => 'light',
                ]],
                ['type' => PageBlockType::LinkTiles, 'props' => [
                    'title' => 'dla kogo?',
                    'items' => [
                        ['label' => '3+', 'text' => 'duże elementy, pojazdy do pchania', 'href' => '/c/pojazdy'],
                        ['label' => '6+', 'text' => 'figurki ruchome, proste łamigłówki', 'href' => '/c/figurki-ruchome'],
                        ['label' => '8+', 'text' => 'puzzle 3D, labirynty', 'href' => '/c/puzzle-3d'],
                        ['label' => '12+', 'text' => 'trudne łamigłówki, modele do składania', 'href' => '/c/gry-logiczne'],
                    ],
                ]],
                ['type' => PageBlockType::CategoryTiles, 'props' => [
                    'title' => 'rodzaj zabawy',
                    'items' => [
                        ['category' => 'figurki-ruchome', 'description' => ''],
                        ['category' => 'puzzle-3d', 'description' => ''],
                        ['category' => 'gry-logiczne', 'description' => ''],
                        ['category' => 'pojazdy', 'description' => ''],
                    ],
                    'linkLabel' => '',
                    'linkHref' => '',
                ]],
                ['type' => PageBlockType::ProductGrid, 'props' => [
                    'title' => 'nowe na półce',
                    'source' => 'newest',
                    'category' => '',
                    'products' => [],
                    'limit' => 4,
                    'linkLabel' => 'zobacz wszystkie',
                    'linkHref' => '/katalog',
                ]],
                ['type' => PageBlockType::Banner, 'props' => [
                    'eyebrow' => 'bezpiecznie, wprost',
                    'title' => 'Wiek i małe elementy piszemy przy każdej zabawce.',
                    'text' => 'Te z ostrzeżeniem „0–3” są oznaczone na liście i na stronie produktu.',
                    'ctaLabel' => '',
                    'ctaHref' => '',
                    'tone' => 'accent',
                ]],
            ],
        ];
    }
}
