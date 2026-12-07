<?php

namespace App\Newsletter;

use App\Enums\NewsletterSource;
use App\Models\Store;
use App\Newsletter\Actions\RequestSubscription;
use App\Stores\CurrentStore;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

final class ProcessNewsletterRequest implements ShouldBeEncrypted, ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /** @var list<int> */
    public array $backoff = [10, 60];

    public function __construct(
        public readonly int $storeId,
        public readonly string $email,
        public readonly NewsletterSource $source,
        public readonly ConsentContext $context,
    ) {}

    public function handle(RequestSubscription $requestSubscription, CurrentStore $currentStore): void
    {
        $store = Store::query()->find($this->storeId);

        if ($store !== null) {
            $currentStore->runAs($store, fn () => $requestSubscription($store, $this->email, $this->source, $this->context));
        }
    }
}
