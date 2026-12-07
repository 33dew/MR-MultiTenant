<?php

namespace App\Newsletter;

use App\Enums\NewsletterSource;
use App\Models\Store;
use Illuminate\Contracts\Bus\Dispatcher;
use Throwable;

final readonly class NewsletterOptIn
{
    public function __construct(private Dispatcher $bus) {}

    public function __invoke(Store $store, string $email, NewsletterSource $source, ConsentContext $context): void
    {
        try {
            $this->bus->dispatch(new ProcessNewsletterRequest($store->id, mb_strtolower(trim($email)), $source, $context));
        } catch (Throwable $exception) {
            report($exception);
        }
    }
}
