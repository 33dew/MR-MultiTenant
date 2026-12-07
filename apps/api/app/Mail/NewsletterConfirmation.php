<?php

namespace App\Mail;

use App\Models\Store;
use App\Newsletter\NewsletterUrls;
use App\Newsletter\PendingConfirmation;
use Carbon\CarbonImmutable;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

final class NewsletterConfirmation extends Mailable implements ShouldBeEncrypted, ShouldQueue
{
    use Queueable;

    public function __construct(
        public readonly string $storeName,
        public readonly string $storeLocale,
        public readonly string $confirmUrl,
        public readonly int $expiresInHours,
        public readonly string $consentText,
    ) {
        $this->locale($storeLocale);
    }

    public static function for(Store $store, PendingConfirmation $pending): ?self
    {
        $storeUrl = $store->loadMissing('domains')->url();

        if ($storeUrl === null) {
            return null;
        }

        return new self(
            storeName: $store->name,
            storeLocale: $store->locale,
            confirmUrl: NewsletterUrls::confirm($storeUrl, $pending->token),
            expiresInHours: max(1, (int) ceil(CarbonImmutable::now()->diffInMinutes($pending->expiresAt) / 60)),
            consentText: $pending->consentText,
        );
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            from: new Address(config()->string('mail.from.address'), $this->storeName),
            subject: __('mail.newsletter_confirmation.subject', ['store' => $this->storeName]),
        );
    }

    public function content(): Content
    {
        return new Content(
            markdown: 'mail.newsletter-confirmation',
            with: [
                'storeName' => $this->storeName,
                'confirmUrl' => $this->confirmUrl,
                'expiresInHours' => $this->expiresInHours,
                'consentText' => $this->consentText,
            ],
        );
    }
}
