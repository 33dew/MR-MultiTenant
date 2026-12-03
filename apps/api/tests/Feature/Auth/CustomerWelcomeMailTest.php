<?php

use App\Mail\CustomerWelcome;
use App\Models\Customer;
use App\Models\Store;
use Illuminate\Mail\Events\MessageSent;
use Illuminate\Mail\SentMessage;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Mail;
use Symfony\Component\Mime\Email;

it('is written in the language and with the name of the store', function (string $locale, string $subject, string $greeting) {
    $store = Store::factory()->withDomain('zabawki.test')->create(['name' => 'Zabawki', 'locale' => $locale]);
    $customer = Customer::factory()->create(['first_name' => 'Anna', 'email' => 'anna@example.com']);
    $sent = null;
    Event::listen(MessageSent::class, function (MessageSent $event) use (&$sent): void {
        $sent = $event->sent;
    });

    Mail::to($customer)->send(CustomerWelcome::for($customer, $store));

    $message = $sent instanceof SentMessage ? $sent->getOriginalMessage() : null;

    expect($message)->toBeInstanceOf(Email::class);
    assert($message instanceof Email);

    $body = $message->getHtmlBody();

    expect($message->getSubject())->toBe($subject)
        ->and($message->getFrom()[0]->getName())->toBe('Zabawki')
        ->and($body)->toBeString()
        ->and($body)->toContain($greeting)
        ->and($body)->toContain('zabawki.test');
})->with([
    'polish' => ['pl', 'Witaj w sklepie Zabawki', 'Cześć Anna!'],
    'english' => ['en', 'Welcome to Zabawki', 'Hi Anna!'],
]);

it('can be delivered after the store is deleted', function () {
    $store = Store::factory()->withDomain('zabawki.test')->create(['name' => 'Zabawki']);
    $customer = Customer::factory()->create();
    $mail = serialize(CustomerWelcome::for($customer, $store));

    $store->delete();

    $restored = unserialize($mail);
    assert($restored instanceof CustomerWelcome);
    Mail::to($customer)->send($restored);

    expect($restored->storeName)->toBe('Zabawki');
});
