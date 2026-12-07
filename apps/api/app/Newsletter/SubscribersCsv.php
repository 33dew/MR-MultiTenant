<?php

namespace App\Newsletter;

use App\Models\NewsletterSubscription;
use DateTimeInterface;
use Illuminate\Database\Eloquent\Builder;

final class SubscribersCsv
{
    /** @var list<string> */
    public const array HEADER = [
        'email',
        'status',
        'source',
        'requested_at',
        'confirmed_at',
        'unsubscribed_at',
        'consent_version',
        'consent_text',
        'request_ip',
        'confirm_ip',
    ];

    /**
     * @param  Builder<NewsletterSubscription>  $query
     * @param  resource  $output
     */
    public function write(Builder $query, $output): void
    {
        fwrite($output, "\u{FEFF}");
        fputcsv($output, self::HEADER, escape: '');

        foreach ($query->with('latestRequest.confirmation')->lazyById(500) as $subscription) {
            fputcsv($output, array_map(self::cell(...), $this->row($subscription)), escape: '');
        }
    }

    public static function cell(?string $value): string
    {
        if ($value === null) {
            return '';
        }

        return preg_match('/^[=+\-@\t\r]/', $value) === 1 ? "'".$value : $value;
    }

    /** @return list<string|null> */
    private function row(NewsletterSubscription $subscription): array
    {
        $request = $subscription->latestRequest;
        $confirmation = $request?->confirmation;

        return [
            $subscription->email,
            $subscription->status->value,
            $subscription->source->value,
            self::date($subscription->requested_at),
            self::date($subscription->confirmed_at),
            self::date($subscription->unsubscribed_at),
            $request?->consent_version === null ? null : (string) $request->consent_version,
            $request?->consent_text,
            $request?->ip_address,
            $confirmation?->ip_address,
        ];
    }

    private static function date(?DateTimeInterface $date): ?string
    {
        return $date?->format(DateTimeInterface::ATOM);
    }
}
