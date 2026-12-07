<x-mail::message>
# {{ __('mail.newsletter_confirmation.heading') }}

{{ __('mail.newsletter_confirmation.intro', ['store' => $storeName]) }}

> {{ $consentText }}

<x-mail::button :url="$confirmUrl">
{{ __('mail.newsletter_confirmation.action') }}
</x-mail::button>

{{ trans_choice('mail.newsletter_confirmation.expires', $expiresInHours, ['hours' => $expiresInHours]) }}

{{ __('mail.newsletter_confirmation.ignore') }}

{{ __('mail.newsletter_confirmation.outro') }}<br>
{{ $storeName }}
</x-mail::message>
