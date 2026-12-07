<x-mail::message>
# {{ __('mail.newsletter_welcome.heading') }}

{{ __('mail.newsletter_welcome.intro', ['store' => $storeName]) }}

<x-mail::button :url="$storeUrl">
{{ __('mail.newsletter_welcome.action') }}
</x-mail::button>

{{ __('mail.newsletter_welcome.outro') }}<br>
{{ $storeName }}

<x-mail::subcopy>
{{ __('mail.newsletter_welcome.unsubscribe') }} [{{ __('mail.newsletter_welcome.unsubscribe_link') }}]({{ $unsubscribeUrl }})
</x-mail::subcopy>
</x-mail::message>
