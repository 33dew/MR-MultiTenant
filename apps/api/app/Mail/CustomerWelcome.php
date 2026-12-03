<?php

namespace App\Mail;

use App\Models\Customer;
use App\Models\Store;
use App\Support\Markdown;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

final class CustomerWelcome extends Mailable implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public readonly string $firstName,
        public readonly string $storeName,
        public readonly string $storeLocale,
        public readonly ?string $storeUrl,
    ) {
        $this->locale($storeLocale);
    }

    public static function for(Customer $customer, Store $store): self
    {
        return new self(
            firstName: Markdown::escape($customer->first_name),
            storeName: $store->name,
            storeLocale: $store->locale,
            storeUrl: $store->loadMissing('domains')->url(),
        );
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            from: new Address(config()->string('mail.from.address'), $this->storeName),
            subject: __('mail.welcome.subject', ['store' => $this->storeName]),
        );
    }

    public function content(): Content
    {
        return new Content(
            markdown: 'mail.customer-welcome',
            with: [
                'firstName' => $this->firstName,
                'storeName' => $this->storeName,
                'storeUrl' => $this->storeUrl,
            ],
        );
    }
}
