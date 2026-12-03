<?php

namespace App\Models;

use App\Auth\TokenAbility;
use App\Models\Concerns\BelongsToStore;
use App\Models\Scopes\StoreScope;
use Database\Factories\CartFactory;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\MassPrunable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Auth;

class Cart extends Model
{
    use BelongsToStore, HasUuids, MassPrunable;

    /** @use HasFactory<CartFactory> */
    use HasFactory;

    /** @var array<string, mixed> */
    protected $attributes = [
        'version' => 1,
    ];

    /** @var list<string> */
    protected $hidden = [
        'idempotency_key',
    ];

    public static function lifetimeInDays(): int
    {
        return config()->integer('shop.cart.lifetime_days');
    }

    /** @return BelongsTo<Customer, $this> */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    /** @return HasMany<CartItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(CartItem::class)->orderBy('id');
    }

    /**
     * @param  Builder<self>  $query
     * @param  mixed  $value
     * @param  string|null  $field
     * @return Builder<self>
     */
    public function resolveRouteBindingQuery($query, $value, $field = null): Builder
    {
        $customer = Auth::guard(TokenAbility::Customer->guard())->user();

        return $query
            ->where($field ?? $this->getRouteKeyName(), $value)
            ->open()
            ->accessibleBy($customer instanceof Customer ? $customer : null);
    }

    public function isAccessibleBy(?Customer $customer): bool
    {
        return $this->customer_id === null || $this->customer_id === $customer?->id;
    }

    public function extendLifetime(): void
    {
        $this->expires_at = now()->addDays(self::lifetimeInDays());
    }

    /** @return Builder<self> */
    public function prunable(): Builder
    {
        return self::query()->withoutGlobalScope(StoreScope::class)->where('expires_at', '<=', now());
    }

    /** @param  Builder<self>  $query */
    #[Scope]
    protected function open(Builder $query): void
    {
        $query->whereNull('checked_out_at')->where('expires_at', '>', now());
    }

    /** @param  Builder<self>  $query */
    #[Scope]
    protected function accessibleBy(Builder $query, ?Customer $customer): void
    {
        $query->where(function (Builder $query) use ($customer): void {
            $query->whereNull('customer_id');

            if ($customer !== null) {
                $query->orWhere('customer_id', $customer->id);
            }
        });
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'expires_at' => 'datetime',
            'checked_out_at' => 'datetime',
            'version' => 'integer',
        ];
    }
}
