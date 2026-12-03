<?php

namespace App\Mail;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Store;
use App\Orders\ShippingAddress;
use App\Support\Markdown;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

final class OrderConfirmation extends Mailable implements ShouldQueue
{
    use Queueable;

    /**
     * @param  list<array{name: string, quantity: int, unit_price: string, total: string}>  $lines
     * @param  list<string>  $shippingAddress
     */
    public function __construct(
        public readonly string $orderNumber,
        public readonly string $storeName,
        public readonly string $storeLocale,
        public readonly ?string $storeUrl,
        public readonly array $lines,
        public readonly string $subtotal,
        public readonly string $shipping,
        public readonly string $total,
        public readonly array $shippingAddress,
    ) {
        $this->locale($storeLocale);
    }

    public static function for(Order $order, Store $store): self
    {
        $locale = $store->locale;

        return new self(
            orderNumber: $order->number,
            storeName: $store->name,
            storeLocale: $locale,
            storeUrl: $store->loadMissing('domains')->url(),
            lines: array_values($order->items->map(fn (OrderItem $item): array => [
                'name' => Markdown::escape($item->name),
                'quantity' => $item->quantity,
                'unit_price' => $item->unit_price->format($locale),
                'total' => $item->total->format($locale),
            ])->all()),
            subtotal: $order->subtotal->format($locale),
            shipping: $order->shipping_total->format($locale),
            total: $order->total->format($locale),
            shippingAddress: array_map(Markdown::escape(...), ShippingAddress::fromArray($order->shipping_address)->lines()),
        );
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            from: new Address(config()->string('mail.from.address'), $this->storeName),
            subject: __('mail.order_confirmation.subject', ['number' => $this->orderNumber, 'store' => $this->storeName]),
        );
    }

    public function content(): Content
    {
        return new Content(
            markdown: 'mail.order-confirmation',
            with: [
                'orderNumber' => $this->orderNumber,
                'storeName' => $this->storeName,
                'storeUrl' => $this->storeUrl,
                'lines' => $this->lines,
                'subtotal' => $this->subtotal,
                'shipping' => $this->shipping,
                'total' => $this->total,
                'shippingAddress' => $this->shippingAddress,
            ],
        );
    }
}
