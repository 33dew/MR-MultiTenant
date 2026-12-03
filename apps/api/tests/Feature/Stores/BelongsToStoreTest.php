<?php

use App\Http\Middleware\ResolveStoreFromDomain;
use App\Http\Middleware\ResolveStoreFromHeader;
use App\Models\Store;
use App\Stores\CurrentStore;
use App\Stores\StoreNotResolvedException;
use App\Stores\StoreOwnershipViolation;
use Illuminate\Support\Facades\Route;
use Tests\Fixtures\StoreOwnedNote;

use function Pest\Laravel\getJson;

beforeEach(function () {
    StoreOwnedNote::createTable();

    Route::get('/_test/storefront/notes', fn () => StoreOwnedNote::query()->orderBy('body')->pluck('body'))
        ->middleware(ResolveStoreFromDomain::class);
    Route::get('/_test/admin/notes', fn () => StoreOwnedNote::query()->orderBy('body')->pluck('body'))
        ->middleware(ResolveStoreFromHeader::class);
    Route::get('/_test/storefront/notes/{note}', fn (StoreOwnedNote $note) => $note->body)
        ->middleware(['api', ResolveStoreFromDomain::class]);
    Route::get('/_test/admin/notes/{note}', fn (StoreOwnedNote $note) => $note->body)
        ->middleware(['api', ResolveStoreFromHeader::class]);
});

/**
 * @return array{Store, Store}
 */
function storesWithNotes(): array
{
    $main = Store::factory()->withDomain('main.test')->create();
    $niche = Store::factory()->withDomain('niche.test')->create();

    StoreOwnedNote::query()->create(['store_id' => $main->id, 'body' => 'main']);
    StoreOwnedNote::query()->create(['store_id' => $niche->id, 'body' => 'niche']);

    return [$main, $niche];
}

it('returns only rows of the current store', function () {
    [$main, $niche] = storesWithNotes();
    $current = app(CurrentStore::class);

    expect($current->runAs($main, fn () => StoreOwnedNote::query()->pluck('body')->all()))->toBe(['main'])
        ->and($current->runAs($niche, fn () => StoreOwnedNote::query()->pluck('body')->all()))->toBe(['niche']);
});

it('does not find a row of another store by its key', function () {
    [$main] = storesWithNotes();
    $nicheNote = StoreOwnedNote::query()->withoutGlobalScopes()->where('body', 'niche')->sole();

    $found = app(CurrentStore::class)->runAs($main, fn () => StoreOwnedNote::query()->find($nicheNote->id));

    expect($found)->toBeNull();
});

it('returns rows of all stores only in the explicit all-stores mode', function () {
    storesWithNotes();

    $bodies = app(CurrentStore::class)->runAcrossAllStores(
        fn () => StoreOwnedNote::query()->orderBy('body')->pluck('body')->all(),
    );

    expect($bodies)->toBe(['main', 'niche']);
});

it('refuses to query without a resolved store', function () {
    storesWithNotes();

    StoreOwnedNote::query()->get();
})->throws(StoreNotResolvedException::class);

it('fills store_id from the current store on create', function () {
    [, $niche] = storesWithNotes();

    $note = app(CurrentStore::class)->runAs($niche, fn () => StoreOwnedNote::query()->create(['body' => 'new']));

    expect($note->store_id)->toBe($niche->id);
});

it('refuses to create a row for another store', function () {
    [$main, $niche] = storesWithNotes();

    app(CurrentStore::class)->runAs(
        $niche,
        fn () => StoreOwnedNote::query()->create(['store_id' => $main->id, 'body' => 'foreign']),
    );
})->throws(StoreOwnershipViolation::class);

it('refuses to move a row to another store', function () {
    [$main, $niche] = storesWithNotes();

    app(CurrentStore::class)->runAs($main, function () use ($niche) {
        $note = StoreOwnedNote::query()->sole();
        $note->store_id = $niche->id;
        $note->save();
    });
})->throws(StoreOwnershipViolation::class);

it('refuses to update a row loaded for another store', function () {
    [$main, $niche] = storesWithNotes();
    $current = app(CurrentStore::class);

    $note = $current->runAs($main, fn () => StoreOwnedNote::query()->sole());

    $current->runAs($niche, fn () => $note->update(['body' => 'changed']));
})->throws(StoreOwnershipViolation::class);

it('refuses to delete a row loaded for another store', function () {
    [$main, $niche] = storesWithNotes();
    $current = app(CurrentStore::class);

    $note = $current->runAs($main, fn () => StoreOwnedNote::query()->sole());

    $current->runAs($niche, fn () => $note->delete());
})->throws(StoreOwnershipViolation::class);

it('updates and deletes rows of the current store', function () {
    [$main] = storesWithNotes();

    $remaining = app(CurrentStore::class)->runAs($main, function () {
        StoreOwnedNote::query()->sole()->update(['body' => 'changed']);
        StoreOwnedNote::query()->sole()->delete();

        return StoreOwnedNote::query()->count();
    });

    expect($remaining)->toBe(0);
});

it('does not bind a route model of another store', function () {
    storesWithNotes();
    $mainNote = app(CurrentStore::class)->runAcrossAllStores(fn () => StoreOwnedNote::query()->where('body', 'main')->sole());

    getJson("/_test/storefront/notes/{$mainNote->id}", ['X-Store-Domain' => 'niche.test'])->assertNotFound();
    getJson("/_test/storefront/notes/{$mainNote->id}", ['X-Store-Domain' => 'main.test'])->assertOk();
});

it('does not bind a route model of another store for the admin', function () {
    [$main, $niche] = storesWithNotes();
    $mainNote = app(CurrentStore::class)->runAcrossAllStores(fn () => StoreOwnedNote::query()->where('body', 'main')->sole());

    getJson("/_test/admin/notes/{$mainNote->id}", ['X-Store-Id' => (string) $niche->id])->assertNotFound();
    getJson("/_test/admin/notes/{$mainNote->id}", ['X-Store-Id' => (string) $main->id])->assertOk();
    getJson("/_test/admin/notes/{$mainNote->id}")->assertOk();
});

it('scopes storefront requests to the store of the domain', function () {
    storesWithNotes();

    getJson('/_test/storefront/notes', ['X-Store-Domain' => 'niche.test'])
        ->assertOk()
        ->assertExactJson(['niche']);
});

it('scopes admin requests to the store from the header', function () {
    [$main] = storesWithNotes();

    getJson('/_test/admin/notes', ['X-Store-Id' => (string) $main->id])
        ->assertOk()
        ->assertExactJson(['main']);
});

it('lets admin requests without the header see all stores', function () {
    storesWithNotes();

    getJson('/_test/admin/notes')
        ->assertOk()
        ->assertExactJson(['main', 'niche']);
});

it('responds with 404 for an unknown or malformed store id', function (string $storeId) {
    storesWithNotes();

    getJson('/_test/admin/notes', ['X-Store-Id' => $storeId])->assertNotFound();
})->with(['unknown' => '999999', 'malformed' => 'abc', 'empty' => '', 'zero' => '0', 'negative' => '-1', 'overflow' => '99999999999999999999']);
