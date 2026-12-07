<?php

use App\Enums\NewsletterStatus;
use App\Models\NewsletterSubscription;
use App\Models\Store;
use Database\Seeders\NewsletterSeeder;

use function Pest\Laravel\seed;

it('seeds subscribers with their consent trail for every store, once', function () {
    Store::factory()->count(2)->sequence(['slug' => 'druk'], ['slug' => 'zabawki'])->create();

    seed(NewsletterSeeder::class);
    seed(NewsletterSeeder::class);

    $subscriptions = NewsletterSubscription::query()->withoutGlobalScopes()->with('events')->get();
    $confirmed = $subscriptions->firstWhere('email', 'ania.kowalska.zabawki@example.com');

    expect($subscriptions)->toHaveCount(10)
        ->and($subscriptions->where('status', NewsletterStatus::Pending))->toHaveCount(2)
        ->and($confirmed?->events->pluck('type.value')->all())->toBe(['requested', 'confirmed'])
        ->and($confirmed?->events->first()?->consent_text)->toBe(__('newsletter.consent.1'))
        ->and($confirmed?->events->last()?->request_event_id)->toBe($confirmed?->events->first()?->id);
});
