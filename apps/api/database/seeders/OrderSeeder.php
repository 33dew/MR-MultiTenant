<?php

namespace Database\Seeders;

use App\Carts\ShippingRates;
use App\Enums\OrderStatus;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Product;
use App\Models\Scopes\StoreScope;
use App\Models\Store;
use App\Orders\OrderNumberGenerator;
use App\Stores\CurrentStore;
use App\Support\Money\Money;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;
use Illuminate\Support\Collection;

class OrderSeeder extends Seeder
{
    private const int ORDERS_PER_STORE = 18;

    private const array CITIES = [
        ['Warszawa', '00-001'],
        ['Kraków', '30-001'],
        ['Gdańsk', '80-001'],
        ['Wrocław', '50-001'],
        ['Poznań', '60-001'],
        ['Łódź', '90-001'],
    ];

    private const array GUESTS = [
        'Anna Nowak',
        'Piotr Wiśniewski',
        'Katarzyna Wójcik',
        'Tomasz Kamiński',
        'Magdalena Lewandowska',
        'Paweł Zieliński',
    ];

    public function __construct(
        private readonly CurrentStore $currentStore,
        private readonly OrderNumberGenerator $numbers,
        private readonly ShippingRates $shipping,
    ) {}

    public function run(): void
    {
        if (Order::query()->withoutGlobalScope(StoreScope::class)->exists()) {
            return;
        }

        $customer = Customer::query()->where('email', 'klient@multitenant.localhost')->first();

        foreach (Store::query()->active()->orderBy('id')->get() as $store) {
            $products = Product::query()->visibleIn($store)->orderBy('products.id')->get();

            if ($products->isNotEmpty()) {
                $this->currentStore->runAs($store, fn () => $this->seedStore($store, $products, $customer));
            }
        }
    }

    /** @param  Collection<int, Product>  $products */
    private function seedStore(Store $store, Collection $products, ?Customer $customer): void
    {
        $dates = collect(range(1, self::ORDERS_PER_STORE))
            ->map(fn (): CarbonImmutable => CarbonImmutable::now()
                ->subDays(mt_rand(0, 29))
                ->setTime(mt_rand(7, 22), mt_rand(0, 59)))
            ->sort()
            ->values();

        foreach ($dates as $index => $placedAt) {
            $this->seedOrder($store, $products, $placedAt, $index % 3 === 0 ? $customer : null);
        }
    }

    /** @param  Collection<int, Product>  $products */
    private function seedOrder(Store $store, Collection $products, CarbonImmutable $placedAt, ?Customer $customer): void
    {
        $lines = $products->shuffle()->take(mt_rand(1, 3))->map(fn (Product $product): array => [
            'product' => $product,
            'quantity' => mt_rand(1, 3),
        ]);
        $subtotal = $lines->reduce(
            fn (Money $sum, array $line): Money => $sum->add($line['product']->price->multiply($line['quantity'])),
            Money::zero($store->currency),
        );
        $shipping = $this->shipping->flatRate($store->currency);
        $status = $this->statusFor($placedAt);
        $guest = self::GUESTS[mt_rand(0, count(self::GUESTS) - 1)];
        [$city, $postalCode] = self::CITIES[mt_rand(0, count(self::CITIES) - 1)];

        $order = new Order([
            'number' => $this->numbers->next($store, $placedAt->year),
            'email' => $customer->email ?? $this->guestEmail($guest),
            'status' => $status,
            'subtotal' => $subtotal,
            'shipping_total' => $shipping,
            'total' => $subtotal->add($shipping),
            'shipping_address' => [
                'full_name' => $customer?->fullName() ?? $guest,
                'street' => 'ul. Przykładowa '.mt_rand(1, 120),
                'city' => $city,
                'postal_code' => $postalCode,
                'country_code' => 'PL',
                'phone' => null,
            ],
            'placed_at' => $placedAt,
            'paid_at' => $status->countsAsRevenue() ? $placedAt->addMinutes(mt_rand(1, 90)) : null,
        ]);
        $order->customer()->associate($customer);
        $order->created_at = $placedAt;
        $order->updated_at = $placedAt;
        $order->save();

        foreach ($lines as $line) {
            $order->items()->create([
                'product_id' => $line['product']->id,
                'name' => $line['product']->name,
                'sku' => $line['product']->sku,
                'unit_price' => $line['product']->price,
                'quantity' => $line['quantity'],
                'total' => $line['product']->price->multiply($line['quantity']),
                'stock_reserved' => false,
            ]);
        }
    }

    private function statusFor(CarbonImmutable $placedAt): OrderStatus
    {
        $age = (int) $placedAt->diffInDays(CarbonImmutable::now());
        $roll = mt_rand(1, 100);

        return match (true) {
            $roll <= 8 => OrderStatus::Cancelled,
            $age < 2 => $roll <= 60 ? OrderStatus::Pending : OrderStatus::Paid,
            $age < 5 => $roll <= 50 ? OrderStatus::Processing : OrderStatus::Shipped,
            $age < 10 => $roll <= 40 ? OrderStatus::Shipped : OrderStatus::Completed,
            default => OrderStatus::Completed,
        };
    }

    private function guestEmail(string $name): string
    {
        $local = strtr(mb_strtolower(str_replace(' ', '.', $name)), ['ą' => 'a', 'ć' => 'c', 'ę' => 'e', 'ł' => 'l', 'ń' => 'n', 'ó' => 'o', 'ś' => 's', 'ź' => 'z', 'ż' => 'z']);

        return "{$local}@example.com";
    }
}
