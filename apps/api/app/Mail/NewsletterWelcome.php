<?php

namespace App\Mail;

use App\Models\Store;
use App\Newsletter\NewsletterUrls;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Mail\Mailables\Headers;

final class NewsletterWelcome extends Mailable implements ShouldBeEncrypted, ShouldQueue
{
    use Queueable;

    public function __construct(
        public readonly string $storeName,
        public readonly string $storeLocale,
        public readonly string $storeUrl,
        public readonly string $unsubscribeUrl,
        public readonly string $oneClickUnsubscribeUrl,
    ) {
        $this->locale($storeLocale);
    }

    public static function for(Store $store, string $unsubscribeToken): ?self
    {
        $storeUrl = $store->loadMissing('domains')->url();

        if ($storeUrl === null) {
            return null;
        }

        return new self(
            storeName: $store->name,
            storeLocale: $store->locale,
            storeUrl: $storeUrl,
            unsubscribeUrl: NewsletterUrls::unsubscribe($storeUrl, $unsubscribeToken),
            oneClickUnsubscribeUrl: NewsletterUrls::oneClickUnsubscribe($storeUrl, $unsubscribeToken),
        );
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            from: new Address(config()->string('mail.from.address'), $this->storeName),
            subject: __('mail.newsletter_welcome.subject', ['store' => $this->storeName]),
        );
    }

    public function headers(): Headers
    {
        return new Headers(text: [
            'List-Unsubscribe' => "<{$this->oneClickUnsubscribeUrl}>",
            'List-Unsubscribe-Post' => 'List-Unsubscribe=One-Click',
        ]);
    }

    public function content(): Content
    {
        return new Content(
            markdown: 'mail.newsletter-welcome',
            with: [
                'storeName' => $this->storeName,
                'storeUrl' => $this->storeUrl,
                'unsubscribeUrl' => $this->unsubscribeUrl,
            ],
        );
    }
}
