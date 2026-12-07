<?php

use App\Enums\PageBlockType;
use App\Media\MediaVariant;
use App\Models\Media;
use App\Models\Store;
use App\Models\StorePage;
use App\Pages\PublishedPages;
use Database\Factories\StorePageFactory;
use Illuminate\Support\Facades\Cache;

use function Pest\Laravel\assertDatabaseHas;
use function Pest\Laravel\assertDatabaseMissing;
use function Pest\Laravel\call;
use function Pest\Laravel\deleteJson;
use function Pest\Laravel\getJson;
use function Pest\Laravel\postJson;
use function Pest\Laravel\putJson;

/**
 * @param  list<array<string, mixed>>  $content
 * @return array<string, mixed>
 */
function pagePayload(int $version, array $content = [], string $title = 'Strona główna'): array
{
    return [
        'title' => $title,
        'version' => $version,
        'data' => [
            'root' => ['props' => []],
            'content' => $content === [] ? [heroBlock('Nowy nagłówek')] : $content,
        ],
    ];
}

/** @return array<string, mixed> */
function heroBlock(string $title, string $id = 'Hero-1'): array
{
    return ['type' => 'Hero', 'props' => ['id' => $id, 'title' => $title]];
}

function pagesUrl(Store $store, string $suffix = ''): string
{
    return "/api/v1/admin/stores/{$store->id}/pages{$suffix}";
}

it('lists the pages of the store in the path only', function () {
    $store = Store::factory()->create();
    StorePage::factory()->for($store)->published()->create(['slug' => 'home']);
    StorePage::factory()->for($store)->create(['slug' => 'o-nas', 'title' => 'O nas']);
    StorePage::factory()->for(Store::factory())->create(['slug' => 'obca']);

    getJson(pagesUrl($store))
        ->assertOk()
        ->assertJsonPath('data.*.slug', ['home', 'o-nas'])
        ->assertJsonPath('data.0.is_published', true)
        ->assertJsonPath('data.0.has_unpublished_changes', false)
        ->assertJsonPath('data.1.is_published', false)
        ->assertJsonMissingPath('data.0.draft');
});

it('uses the store in the path, not the store selected in the switcher', function () {
    $store = Store::factory()->create();
    $selected = Store::factory()->create();
    StorePage::factory()->for($store)->create(['slug' => 'home']);
    StorePage::factory()->for($selected)->create(['slug' => 'home']);

    getJson(pagesUrl($store, '/home'), ['X-Store-Id' => (string) $selected->id])
        ->assertOk()
        ->assertJsonPath('data.store_id', $store->id);

    putJson(pagesUrl($store, '/home'), pagePayload(1), ['X-Store-Id' => (string) $selected->id])->assertOk();

    expect(StorePage::query()->withoutGlobalScopes()->where('store_id', $selected->id)->sole()->version)->toBe(1);
});

it('shows a page with its draft and published version', function () {
    $store = Store::factory()->create();
    $page = StorePage::factory()->for($store)->published()->create(['draft' => StorePageFactory::hero('Witaj')]);
    $page->draft = StorePageFactory::hero('Witaj ponownie');
    $page->version = 2;
    $page->save();

    getJson(pagesUrl($store, '/home'))
        ->assertOk()
        ->assertJsonPath('data.version', 2)
        ->assertJsonPath('data.published_version', 1)
        ->assertJsonPath('data.has_unpublished_changes', true)
        ->assertJsonPath('data.draft.content.0.props.title', 'Witaj ponownie')
        ->assertJsonPath('data.published.content.0.props.title', 'Witaj');
});

it('answers 404 for a missing page, store or malformed slug', function () {
    $store = Store::factory()->create();

    getJson(pagesUrl($store, '/home'))->assertNotFound();
    getJson('/api/v1/admin/stores/999999/pages/home')->assertNotFound();
    getJson(pagesUrl($store, '/Home'))->assertNotFound();
    getJson(pagesUrl($store, '/'.str_repeat('a', 65)))->assertNotFound();
});

it('creates a page with version 0 and saves drafts with the loaded version', function () {
    $store = Store::factory()->create();

    putJson(pagesUrl($store, '/home'), pagePayload(0))
        ->assertCreated()
        ->assertJsonPath('data.slug', 'home')
        ->assertJsonPath('data.version', 1)
        ->assertJsonPath('data.is_published', false)
        ->assertJsonPath('data.draft.content.0.props.title', 'Nowy nagłówek');

    putJson(pagesUrl($store, '/home'), pagePayload(1, [heroBlock('Drugi nagłówek')], 'Start'))
        ->assertOk()
        ->assertJsonPath('data.version', 2)
        ->assertJsonPath('data.title', 'Start')
        ->assertJsonPath('data.draft.content.0.props.title', 'Drugi nagłówek');

    assertDatabaseHas('store_pages', ['store_id' => $store->id, 'slug' => 'home', 'version' => 2, 'published' => null]);
});

it('keeps empty objects as objects', function () {
    $store = Store::factory()->create();

    $response = putJson(pagesUrl($store, '/home'), pagePayload(0))->assertCreated();

    expect($response->getContent())->toContain('"root":{"props":{}}');
});

it('rejects a draft saved over a newer version', function (int $version) {
    $store = Store::factory()->create();
    StorePage::factory()->for($store)->create(['version' => 3, 'draft' => StorePageFactory::hero('Aktualny')]);

    putJson(pagesUrl($store, '/home'), pagePayload($version))
        ->assertConflict()
        ->assertJsonPath('reason', 'page_changed');

    $page = StorePage::query()->withoutGlobalScopes()->sole();

    expect($page->version)->toBe(3)
        ->and($page->draft->content[0]['props']['title'] ?? null)->toBe('Aktualny');
})->with(['older' => 2, 'newer' => 4, 'create over existing' => 0]);

it('rejects saving a page that was deleted in the meantime', function () {
    putJson(pagesUrl(Store::factory()->create(), '/home'), pagePayload(2))
        ->assertConflict()
        ->assertJsonPath('reason', 'page_changed');

    assertDatabaseMissing('store_pages', ['slug' => 'home']);
});

it('validates the Puck document', function (array $payload, string $field) {
    /** @var array<string, mixed> $payload */
    putJson(pagesUrl(Store::factory()->create(), '/home'), [...pagePayload(0), ...$payload])
        ->assertUnprocessable()
        ->assertJsonValidationErrors($field);
})->with([
    'missing title' => [['title' => ''], 'title'],
    'missing version' => [['version' => null], 'version'],
    'negative version' => [['version' => -1], 'version'],
    'missing data' => [['data' => null], 'data'],
    'unknown top-level key' => [['data' => ['content' => [], 'zones' => []]], 'data'],
    'content not a list' => [['data' => ['content' => ['hero' => heroBlock('A')]]], 'data.content'],
    'missing content' => [['data' => ['root' => ['props' => []]]], 'data.content'],
    'unknown block type' => [['data' => ['content' => [['type' => 'Script', 'props' => ['id' => 'x']]]]], 'data.content.0.type'],
    'props as a list' => [['data' => ['content' => [['type' => 'Hero', 'props' => ['a', 'b']]]]], 'data.content.0.props'],
    'props missing' => [['data' => ['content' => [['type' => 'Hero']]]], 'data.content.0.props'],
    'block without id' => [['data' => ['content' => [['type' => 'Hero', 'props' => ['title' => 'A']]]]], 'data.content.0.props.id'],
    'duplicate block ids' => [['data' => ['content' => [heroBlock('A', 'x'), heroBlock('B', 'x')]]], 'data.content.0.props.id'],
    'unknown block key' => [['data' => ['content' => [[...heroBlock('A'), 'readOnly' => true]]]], 'data.content.0'],
    'root props as a list' => [['data' => ['root' => ['props' => ['a']], 'content' => []]], 'data.root.props'],
]);

it('limits the size and the number of blocks of a page', function () {
    $store = Store::factory()->create();
    config(['shop.pages.max_bytes' => 2048, 'shop.pages.max_blocks' => 3]);

    putJson(pagesUrl($store, '/home'), pagePayload(0, [heroBlock(str_repeat('x', 2048))]))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['data' => 'Pole treść strony może mieć co najwyżej 2 KB.']);

    $blocks = array_map(fn (int $index): array => heroBlock('A', "Hero-{$index}"), range(1, 4));

    putJson(pagesUrl($store, '/home'), pagePayload(0, $blocks))
        ->assertUnprocessable()
        ->assertJsonValidationErrors('data.content');
});

it('limits the number of images a page uses, as the storefront loads at most that many', function () {
    $store = Store::factory()->create();
    config(['shop.pages.max_media' => 2]);
    $gallery = fn (int ...$ids): array => ['type' => 'Gallery', 'props' => ['id' => 'Gallery-1', 'items' => array_map(fn (int $id): array => ['imageId' => $id], $ids)]];

    putJson(pagesUrl($store, '/home'), pagePayload(0, [$gallery(1, 2, 3)]))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['data' => 'Strona może używać co najwyżej 2 zdjęć.']);
    putJson(pagesUrl($store, '/home'), pagePayload(0, [$gallery(1, 2, 2)]))->assertCreated();
});

it('refuses to publish a page with an image that is not processed yet', function () {
    $store = Store::factory()->create();
    $pending = Media::factory()->processing()->create();
    $block = ['type' => 'Hero', 'props' => ['id' => 'Hero-1', 'title' => 'Hej', 'imageId' => $pending->id]];
    putJson(pagesUrl($store, '/home'), pagePayload(0, [$block]))->assertCreated();

    postJson(pagesUrl($store, '/home/publish'), ['version' => 1])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['data' => __('errors.media.not_ready')]);

    $pending->markReady([new MediaVariant(400, 300, 'media/x/400.webp')], 400, 300);
    $pending->save();

    postJson(pagesUrl($store, '/home/publish'), ['version' => 1])->assertOk();
});

it('accepts every block type from the shared block list', function () {
    $types = array_map(fn (PageBlockType $type): string => $type->value, PageBlockType::cases());
    $blocks = array_map(fn (string $type): array => ['type' => $type, 'props' => ['id' => "{$type}-1"]], $types);

    putJson(pagesUrl(Store::factory()->create(), '/home'), pagePayload(0, $blocks))
        ->assertCreated()
        ->assertJsonPath('data.draft.content.*.type', $types);
});

it('publishes the draft of the given version', function () {
    $store = Store::factory()->withDomain('shop.test')->create();
    putJson(pagesUrl($store, '/home'), pagePayload(0))->assertCreated();

    postJson(pagesUrl($store, '/home/publish'), ['version' => 1])
        ->assertOk()
        ->assertJsonPath('data.is_published', true)
        ->assertJsonPath('data.published_version', 1)
        ->assertJsonPath('data.has_unpublished_changes', false)
        ->assertJsonPath('data.published.content.0.props.title', 'Nowy nagłówek');

    putJson(pagesUrl($store, '/home'), pagePayload(1, [heroBlock('Szkic')]))
        ->assertOk()
        ->assertJsonPath('data.has_unpublished_changes', true)
        ->assertJsonPath('data.published.content.0.props.title', 'Nowy nagłówek');

    getJson('/api/v1/pages/home', ['X-Store-Domain' => 'shop.test'])
        ->assertOk()
        ->assertJsonPath('data.published.content.0.props.title', 'Nowy nagłówek');
});

it('refuses to publish a version the editor has not seen', function () {
    $store = Store::factory()->create();
    StorePage::factory()->for($store)->create(['version' => 2]);

    postJson(pagesUrl($store, '/home/publish'), ['version' => 1])
        ->assertConflict()
        ->assertJsonPath('reason', 'page_changed');
    postJson(pagesUrl($store, '/home/publish'), [])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('version');
    postJson(pagesUrl($store, '/nope/publish'), ['version' => 1])
        ->assertConflict()
        ->assertJsonPath('reason', 'page_changed');

    assertDatabaseHas('store_pages', ['slug' => 'home', 'published' => null]);
});

it('refreshes the storefront cache on publish, unpublish and delete', function () {
    $store = Store::factory()->withDomain('shop.test')->create();
    StorePage::factory()->for($store)->published()->create(['draft' => StorePageFactory::hero('Stary')]);
    $storefrontTitle = fn (): mixed => getJson('/api/v1/pages/home', ['X-Store-Domain' => 'shop.test'])->json('data.published.content.0.props.title');

    expect($storefrontTitle())->toBe('Stary')
        ->and(Cache::get(PublishedPages::key($store->id, 'home', 0)))->toBeArray();

    putJson(pagesUrl($store, '/home'), pagePayload(1, [heroBlock('Nowy')]))->assertOk();
    expect($storefrontTitle())->toBe('Stary');

    postJson(pagesUrl($store, '/home/publish'), ['version' => 2])->assertOk();
    expect($storefrontTitle())->toBe('Nowy');

    deleteJson(pagesUrl($store, '/home/publish'))
        ->assertOk()
        ->assertJsonPath('data.is_published', false)
        ->assertJsonPath('data.published', null);
    getJson('/api/v1/pages/home', ['X-Store-Domain' => 'shop.test'])->assertNotFound();

    postJson(pagesUrl($store, '/home/publish'), ['version' => 2])->assertOk();
    expect($storefrontTitle())->toBe('Nowy');

    deleteJson(pagesUrl($store, '/home'))->assertNoContent();
    getJson('/api/v1/pages/home', ['X-Store-Domain' => 'shop.test'])->assertNotFound();
    getJson(pagesUrl($store, '/home'))->assertNotFound();
    getJson(pagesUrl($store))->assertOk()->assertJsonCount(0, 'data');
});

it('never touches the page of the same slug in another store', function () {
    $store = Store::factory()->withDomain('auto.test')->create();
    $other = Store::factory()->withDomain('druk.test')->create();
    StorePage::factory()->for($store)->published()->create(['draft' => StorePageFactory::hero('Auto')]);
    StorePage::factory()->for($other)->published()->create(['draft' => StorePageFactory::hero('Druk')]);

    putJson(pagesUrl($store, '/home'), pagePayload(1, [heroBlock('Auto 2')]))->assertOk();
    postJson(pagesUrl($store, '/home/publish'), ['version' => 2])->assertOk();

    getJson('/api/v1/pages/home', ['X-Store-Domain' => 'auto.test'])->assertJsonPath('data.published.content.0.props.title', 'Auto 2');
    getJson('/api/v1/pages/home', ['X-Store-Domain' => 'druk.test'])->assertJsonPath('data.published.content.0.props.title', 'Druk');

    deleteJson(pagesUrl($store, '/home'))->assertNoContent();

    getJson(pagesUrl($other, '/home'))->assertOk()->assertJsonPath('data.version', 1);
    getJson('/api/v1/pages/home', ['X-Store-Domain' => 'druk.test'])->assertOk();
});

it('answers PUT with a Polish conflict message', function () {
    $store = Store::factory()->create();
    StorePage::factory()->for($store)->create(['version' => 5]);

    putJson(pagesUrl($store, '/home'), pagePayload(4))
        ->assertConflict()
        ->assertJsonPath('message', 'Strona zmieniła się od chwili otwarcia edytora (wersja 4, teraz 5). Wczytaj ją ponownie i nanieś zmiany jeszcze raz.');
});

it('ignores a stale store id in the header, because the store is in the path', function () {
    $store = Store::factory()->create();
    StorePage::factory()->for($store)->create();

    getJson(pagesUrl($store, '/home'), ['X-Store-Id' => '999999'])
        ->assertOk()
        ->assertJsonPath('data.store_id', $store->id);
    putJson(pagesUrl($store, '/home'), pagePayload(1), ['X-Store-Id' => '999999'])->assertOk();
});

it('keeps the version growing when a deleted page is created again', function () {
    $store = Store::factory()->withDomain('shop.test')->create();
    putJson(pagesUrl($store, '/home'), pagePayload(0))->assertCreated();
    putJson(pagesUrl($store, '/home'), pagePayload(1, [heroBlock('Druga')]))->assertOk();
    postJson(pagesUrl($store, '/home/publish'), ['version' => 2])->assertOk();

    deleteJson(pagesUrl($store, '/home'))->assertNoContent();

    putJson(pagesUrl($store, '/home'), pagePayload(0, [heroBlock('Nowa strona')]))
        ->assertCreated()
        ->assertJsonPath('data.version', 3)
        ->assertJsonPath('data.is_published', false)
        ->assertJsonPath('data.published', null);

    putJson(pagesUrl($store, '/home'), pagePayload(1, [heroBlock('Stary edytor')]))
        ->assertConflict()
        ->assertJsonPath('reason', 'page_changed');
    postJson(pagesUrl($store, '/home/publish'), ['version' => 1])
        ->assertConflict()
        ->assertJsonPath('reason', 'page_changed');

    getJson(pagesUrl($store, '/home'))->assertJsonPath('data.draft.content.0.props.title', 'Nowa strona');
    getJson('/api/v1/pages/home', ['X-Store-Domain' => 'shop.test'])->assertNotFound();
});

it('answers a publish of a deleted page with a conflict', function () {
    $store = Store::factory()->create();
    StorePage::factory()->for($store)->create();

    deleteJson(pagesUrl($store, '/home'))->assertNoContent();

    postJson(pagesUrl($store, '/home/publish'), ['version' => 1])
        ->assertConflict()
        ->assertJsonPath('reason', 'page_changed');
});

it('keeps nested empty objects and objects with numeric keys as objects', function () {
    $store = Store::factory()->create();
    $payload = '{"title":"Start","version":0,"data":{"root":{"props":{}},"content":[{"type":"Hero","props":{"id":"Hero-1","title":"A","meta":{},"labels":{"0":"zero","1":"jeden"},"list":["a",{}],"empty":[]}}]}}';

    call('PUT', pagesUrl($store, '/home'), server: ['CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json'], content: $payload)
        ->assertCreated();

    $assertTypes = function (string $json, string $document): void {
        $props = fn (string $path): mixed => data_get(json_decode($json, false), "data.{$document}.{$path}");

        expect($props('root.props'))->toBeInstanceOf(stdClass::class)
            ->and($props('content.0.props.meta'))->toBeInstanceOf(stdClass::class)
            ->and($props('content.0.props.labels'))->toBeInstanceOf(stdClass::class)
            ->and((array) $props('content.0.props.labels'))->toBe(['0' => 'zero', '1' => 'jeden'])
            ->and($props('content.0.props.list.0'))->toBe('a')
            ->and($props('content.0.props.list.1'))->toBeInstanceOf(stdClass::class)
            ->and($props('content.0.props.empty'))->toBe([]);
    };

    $assertTypes((string) getJson(pagesUrl($store, '/home'))->getContent(), 'draft');

    postJson(pagesUrl($store, '/home/publish'), ['version' => 1])->assertOk();
    $store->domains()->create(['host' => 'shop.test', 'is_primary' => true]);

    foreach ([1, 2] as $read) {
        $assertTypes((string) getJson('/api/v1/pages/home', ['X-Store-Domain' => 'shop.test'])->assertOk()->getContent(), 'published');
    }
});
