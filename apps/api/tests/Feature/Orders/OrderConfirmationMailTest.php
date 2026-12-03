<?php

use App\Mail\OrderConfirmation;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Store;
use App\Support\Money\Money;
use Illuminate\Mail\Events\MessageSent;
use Illuminate\Mail\SentMessage;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Mail;
use Symfony\Component\Mime\Email;

it('is written in the language and with the name of the store', function (string $locale, string $subject, array $fragments) {
    $store = Store::factory()->withDomain('zabawki.test')->create(['name' => 'Zabawki', 'locale' => $locale]);
    $order = Order::factory()->forStore($store)->create([
        'number' => 'ZAB-2026-000007',
        'subtotal' => Money::of(4998, $store->currency),
        'shipping_total' => Money::of(1499, $store->currency),
        'total' => Money::of(6497, $store->currency),
        'shipping_address' => ['full_name' => 'Anna Nowak', 'street' => 'ul. Długa 5', 'city' => 'Gdańsk', 'postal_code' => '80-001', 'country_code' => 'PL', 'phone' => null],
    ]);
    OrderItem::factory()->for($order)->create([
        'name' => 'Klocki',
        'quantity' => 2,
        'unit_price' => Money::of(2499, $store->currency),
        'total' => Money::of(4998, $store->currency),
    ]);
    $sent = null;
    Event::listen(MessageSent::class, function (MessageSent $event) use (&$sent): void {
        $sent = $event->sent;
    });

    Mail::to('anna@example.com')->send(OrderConfirmation::for($order->load('items'), $store));

    $message = $sent instanceof SentMessage ? $sent->getOriginalMessage() : null;
    assert($message instanceof Email);
    $body = $message->getHtmlBody();
    assert(is_string($body));

    expect($message->getSubject())->toBe($subject)
        ->and($message->getFrom()[0]->getName())->toBe('Zabawki');

    foreach (['Klocki', 'ZAB-2026-000007', 'Gdańsk', 'zabawki.test', ...$fragments] as $fragment) {
        expect(html_entity_decode($body))->toContain($fragment);
    }
})->with([
    'polish' => ['pl', 'Potwierdzenie zamówienia ZAB-2026-000007, Zabawki', ['Dziękujemy za zamówienie!', '64,97']],
    'english' => ['en', 'Order ZAB-2026-000007 confirmed, Zabawki', ['Thank you for your order!', '64.97']],
]);
