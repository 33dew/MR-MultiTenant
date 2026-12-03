<x-mail::message>
# {{ __('mail.welcome.greeting', ['name' => $firstName]) }}

{{ __('mail.welcome.intro', ['store' => $storeName]) }}

{{ __('mail.welcome.shared_account') }}

@if ($storeUrl)
<x-mail::button :url="$storeUrl">
{{ __('mail.welcome.action') }}
</x-mail::button>
@endif

{{ __('mail.welcome.outro') }}<br>
{{ $storeName }}
</x-mail::message>
