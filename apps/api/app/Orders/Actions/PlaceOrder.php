<?php

namespace App\Orders\Actions;

use App\Carts\CartChanged;
use App\Carts\CartClosed;
use App\Carts\CartLine;
use App\Carts\CartPricing;
use App\Carts\CartSummary;
use App\Enums\LegalDocumentType;
use App\Legal\LegalAcceptanceOutdated;
use App\Legal\LegalDocuments;
use App\Mail\OrderConfirmation;
use App\Models\Cart;
use App\Models\Customer;
use App\Models\LegalDocument;
use App\Models\Order;
use App\Models\Store;
use App\Orders\CheckoutDetails;
use App\Orders\OrderNumberGenerator;
use App\Orders\PlacedOrder;
use App\Orders\ShippingAddress;
use App\Support\Validation\ValidationMessage;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;
use Throwable;

final readonly class PlaceOrder
{
    public function __construct(
        private CartPricing $pricing,
        private OrderNumberGenerator $numbers,
        private LegalDocuments $legal,
    ) {}

    public function __invoke(Store $store, CheckoutDetails $details): PlacedOrder
    {
        $placed = DB::transaction(fn (): PlacedOrder => $this->place($this->lockStore($store), $details));

        if ($placed->wasCreated) {
            try {
                Mail::to($placed->order->email)->queue(OrderConfirmation::for($placed->order, $store));
            } catch (Throwable $exception) {
                report($exception);
            }
        }

        return $placed;
    }

    private function lockStore(Store $store): Store
    {
        return Store::query()->whereKey($store->id)->sharedLock()->first()
            ?? throw (new ModelNotFoundException)->setModel(Store::class, [$store->id]);
    }

    private function place(Store $store, CheckoutDetails $details): PlacedOrder
    {
        $cart = Cart::query()->whereKey($details->cartId)->lockForUpdate()->first();
        $existing = Order::query()->where('cart_id', $details->cartId)->first();

        if ($existing !== null) {
            $this->ensureCanReplay($existing, $details);

            return new PlacedOrder($existing->load('items'), wasCreated: false);
        }

        if ($cart === null || ! $cart->isAccessibleBy($details->customer) || $cart->expires_at->isPast()) {
            throw (new ModelNotFoundException)->setModel(Cart::class, [$details->cartId]);
        }

        if ($cart->checked_out_at !== null) {
            throw CartClosed::alreadyCheckedOut();
        }

        if ($details->cartVersion !== null && $details->cartVersion !== $cart->version) {
            throw CartChanged::sinceVersion($details->cartVersion, $cart->version);
        }

        $summary = $this->pricing->summarize($cart, $store, lockProducts: true);
        $this->ensureCanBeOrdered($summary);
        $acceptance = $this->legalAcceptance($store, $details);

        $order = $this->createOrder($store, $cart, $summary, $details, $acceptance);
        $this->closeCart($cart, $details->customer);

        return new PlacedOrder($order, wasCreated: true);
    }

    /** @param  array{terms: ?LegalDocument, privacy: ?LegalDocument}  $acceptance */
    private function createOrder(Store $store, Cart $cart, CartSummary $summary, CheckoutDetails $details, array $acceptance): Order
    {
        $placedAt = now();

        $order = new Order([
            'number' => $this->numbers->next($store, $placedAt->year),
            'email' => $this->email($details),
            'subtotal' => $summary->subtotal,
            'shipping_total' => $summary->shipping,
            'total' => $summary->total,
            'shipping_address' => $this->shippingAddress($details)->toArray(),
            'placed_at' => $placedAt,
        ]);
        $order->cart_id = $cart->id;
        $order->customer()->associate($details->customer);
        $order->acceptedTerms()->associate($acceptance['terms']);
        $order->acceptedPrivacy()->associate($acceptance['privacy']);
        $order->save();

        foreach ($summary->lines as $line) {
            $this->addItem($order, $line);
        }

        return $order->load('items');
    }

    private function addItem(Order $order, CartLine $line): void
    {
        $reservesStock = $line->product->stock_quantity !== null;

        $order->items()->create([
            'product_id' => $line->product->id,
            'name' => $line->product->name,
            'sku' => $line->product->sku,
            'unit_price' => $line->unitPrice,
            'quantity' => $line->quantity,
            'total' => $line->total,
            'stock_reserved' => $reservesStock,
        ]);

        if ($reservesStock) {
            $line->product->decrement('stock_quantity', $line->quantity);
        }
    }

    private function closeCart(Cart $cart, ?Customer $customer): void
    {
        $cart->items()->delete();

        if ($customer !== null && $cart->customer_id === null) {
            $cart->customer()->associate($customer);
        }

        $cart->checked_out_at = now();
        $cart->save();
    }

    private function ensureCanBeOrdered(CartSummary $summary): void
    {
        if ($summary->isEmpty()) {
            throw ValidationException::withMessages(['cart_id' => __('errors.cart.empty')]);
        }

        $problems = [];

        foreach ($summary->unavailableLines() as $line) {
            $problems["items.{$line->product->id}"] = $line->problem->value ?? '';
        }

        if ($problems !== []) {
            throw ValidationException::withMessages($problems);
        }
    }

    /**
     * @return array{terms: ?LegalDocument, privacy: ?LegalDocument}
     *
     * @throws ValidationException
     */
    private function legalAcceptance(Store $store, CheckoutDetails $details): array
    {
        $terms = $this->legal->current($store, LegalDocumentType::Terms);
        $privacy = $this->legal->current($store, LegalDocumentType::Privacy);

        if ($terms === null && $privacy === null) {
            return ['terms' => null, 'privacy' => null];
        }

        if (! $details->acceptedTerms) {
            throw ValidationException::withMessages(['accept_terms' => ValidationMessage::for('accepted', 'accept_terms')]);
        }

        if ($terms?->id !== $details->acceptedTermsId || $privacy?->id !== $details->acceptedPrivacyId) {
            throw LegalAcceptanceOutdated::make();
        }

        return ['terms' => $terms, 'privacy' => $privacy];
    }

    private function ensureCanReplay(Order $order, CheckoutDetails $details): void
    {
        if ($order->customer_id !== null && $order->customer_id !== $details->customer?->id) {
            throw (new ModelNotFoundException)->setModel(Cart::class, [$details->cartId]);
        }

        if ($order->customer_id === null && ! hash_equals($order->email, $details->email ?? $details->customer->email ?? '')) {
            throw CartClosed::alreadyCheckedOut();
        }
    }

    private function email(CheckoutDetails $details): string
    {
        return $details->email ?? $details->customer->email ?? throw ValidationException::withMessages([
            'email' => ValidationMessage::for('required', 'email'),
        ]);
    }

    private function shippingAddress(CheckoutDetails $details): ShippingAddress
    {
        if ($details->addressId === null) {
            return $details->shippingAddress ?? throw ValidationException::withMessages([
                'shipping_address' => ValidationMessage::for('required', 'shipping_address'),
            ]);
        }

        $address = $details->customer?->addresses()->find($details->addressId);

        return $address === null
            ? throw ValidationException::withMessages(['address_id' => ValidationMessage::for('exists', 'address_id')])
            : ShippingAddress::fromAddress($address, $details->customer->phone);
    }
}
