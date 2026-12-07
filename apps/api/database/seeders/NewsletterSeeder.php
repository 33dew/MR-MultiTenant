<?php

namespace Database\Seeders;

use App\Enums\NewsletterEventType;
use App\Enums\NewsletterSource;
use App\Enums\NewsletterStatus;
use App\Models\Store;
use App\Newsletter\NewsletterConsent;
use App\Stores\CurrentStore;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;

class NewsletterSeeder extends Seeder
{
    /** @var list<array{string, NewsletterStatus, NewsletterSource, int}> */
    private const array SUBSCRIBERS = [
        ['ania.kowalska', NewsletterStatus::Confirmed, NewsletterSource::Form, 40],
        ['marek.nowak', NewsletterStatus::Confirmed, NewsletterSource::Checkout, 25],
        ['ola.wisniewska', NewsletterStatus::Confirmed, NewsletterSource::Registration, 12],
        ['piotr.zielinski', NewsletterStatus::Pending, NewsletterSource::Form, 1],
        ['kasia.lewandowska', NewsletterStatus::Unsubscribed, NewsletterSource::Form, 30],
    ];

    public function __construct(private readonly CurrentStore $currentStore) {}

    public function run(): void
    {
        Store::query()->orderBy('id')->each(function (Store $store): void {
            $this->currentStore->runAs($store, function () use ($store): void {
                foreach (self::SUBSCRIBERS as $index => [$name, $status, $source, $daysAgo]) {
                    $email = "{$name}.{$store->slug}@example.com";

                    if ($store->newsletterSubscriptions()->where('email', $email)->exists()) {
                        continue;
                    }

                    $this->subscribe($store, $email, $status, $source, CarbonImmutable::now()->subDays($daysAgo), $index);
                }
            });
        });
    }

    private function subscribe(Store $store, string $email, NewsletterStatus $status, NewsletterSource $source, CarbonImmutable $requestedAt, int $index): void
    {
        $ip = '192.0.2.'.($index + 10);
        $confirmedAt = $status === NewsletterStatus::Pending ? null : $requestedAt->addHour();
        $unsubscribedAt = $status === NewsletterStatus::Unsubscribed ? $requestedAt->addDays(7) : null;

        $subscription = $store->newsletterSubscriptions()->forceCreate([
            'email' => $email,
            'status' => $status,
            'source' => $source,
            'requested_at' => $requestedAt,
            'confirmed_at' => $confirmedAt,
            'unsubscribed_at' => $unsubscribedAt,
        ]);

        $consent = [
            'consent_version' => NewsletterConsent::current($store)->version,
            'consent_text' => NewsletterConsent::current($store)->text,
            'ip_address' => $ip,
        ];
        $request = $subscription->events()->forceCreate([...$consent, 'type' => NewsletterEventType::Requested, 'created_at' => $requestedAt]);

        if ($confirmedAt !== null) {
            $subscription->events()->forceCreate([...$consent, 'type' => NewsletterEventType::Confirmed, 'request_event_id' => $request->id, 'created_at' => $confirmedAt]);
        }

        if ($unsubscribedAt !== null) {
            $subscription->events()->forceCreate(['type' => NewsletterEventType::Unsubscribed, 'ip_address' => $ip, 'created_at' => $unsubscribedAt]);
        }
    }
}
