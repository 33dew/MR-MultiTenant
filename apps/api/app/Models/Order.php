<?php

namespace App\Models;

use App\Casts\MoneyCast;
use App\Enums\Currency;
use App\Enums\OrderStatus;
use App\Models\Concerns\BelongsToStore;
use App\Support\Money\Money;
use Database\Factories\OrderFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property Money $subtotal
 * @property Money $shipping_total
 * @property Money $total
 */
#[Fillable(['number', 'customer_id', 'cart_id', 'email', 'status', 'subtotal', 'shipping_total', 'total', 'shipping_address', 'placed_at', 'paid_at'])]
class Order extends Model
{
    use BelongsToStore;

    /** @use HasFactory<OrderFactory> */
    use HasFactory;

    /** @var array<string, mixed> */
    protected $attributes = [
        'status' => 'pending',
    ];

    /** @return BelongsTo<Customer, $this> */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    /** @return BelongsTo<LegalDocument, $this> */
    public function acceptedTerms(): BelongsTo
    {
        return $this->belongsTo(LegalDocument::class, 'accepted_terms_id');
    }

    /** @return BelongsTo<LegalDocument, $this> */
    public function acceptedPrivacy(): BelongsTo
    {
        return $this->belongsTo(LegalDocument::class, 'accepted_privacy_id');
    }

    /** @return HasMany<OrderItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class)->orderBy('id');
    }

    /** @param  Builder<self>  $query */
    #[Scope]
    protected function countingAsRevenue(Builder $query): void
    {
        $query->whereIn($this->qualifyColumn('status'), OrderStatus::revenueStatuses());
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'status' => OrderStatus::class,
            'currency' => Currency::class,
            'subtotal' => MoneyCast::class,
            'shipping_total' => MoneyCast::class,
            'total' => MoneyCast::class,
            'shipping_address' => 'array',
            'placed_at' => 'datetime',
            'paid_at' => 'datetime',
        ];
    }
}
