<x-mail::message>
# {{ __('mail.order_confirmation.heading') }}

{{ __('mail.order_confirmation.intro', ['number' => $orderNumber, 'store' => $storeName]) }}

<x-mail::table>
| {{ __('mail.order_confirmation.product') }} | {{ __('mail.order_confirmation.quantity') }} | {{ __('mail.order_confirmation.price') }} | {{ __('mail.order_confirmation.line_total') }} |
|:--|:-:|--:|--:|
@foreach ($lines as $line)
| {{ $line['name'] }} | {{ $line['quantity'] }} | {{ $line['unit_price'] }} | {{ $line['total'] }} |
@endforeach
| | | {{ __('mail.order_confirmation.subtotal') }} | {{ $subtotal }} |
| | | {{ __('mail.order_confirmation.shipping') }} | {{ $shipping }} |
| | | **{{ __('mail.order_confirmation.total') }}** | **{{ $total }}** |
</x-mail::table>

**{{ __('mail.order_confirmation.shipping_address') }}**<br>
@foreach ($shippingAddress as $addressLine)
{{ $addressLine }}<br>
@endforeach

@if ($storeUrl)
<x-mail::button :url="$storeUrl">
{{ __('mail.order_confirmation.action') }}
</x-mail::button>
@endif

{{ __('mail.order_confirmation.outro') }}<br>
{{ $storeName }}
</x-mail::message>
