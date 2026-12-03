<?php

namespace App\Models;

use Database\Factories\StoreDomainFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

#[Fillable(['store_id', 'host', 'is_primary'])]
class StoreDomain extends Model
{
    /** @use HasFactory<StoreDomainFactory> */
    use HasFactory;

    /** @var array<string, mixed> */
    protected $attributes = [
        'is_primary' => false,
    ];

    public static function normalizeHost(string $host): string
    {
        $host = Str::of($host)->trim()->lower()->toString();

        return rtrim(preg_replace('/:\d+$/', '', $host) ?? $host, '.');
    }

    /** @return BelongsTo<Store, $this> */
    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    /** @return Attribute<string, string> */
    protected function host(): Attribute
    {
        return Attribute::make(
            set: fn (string $value): string => self::normalizeHost($value),
        );
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'is_primary' => 'boolean',
        ];
    }
}
