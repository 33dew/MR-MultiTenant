<?php

namespace App\Models;

use App\Enums\LegalDocumentType;
use App\Models\Concerns\BelongsToStore;
use Carbon\CarbonImmutable;
use Database\Factories\LegalDocumentFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use LogicException;

/**
 * @property LegalDocumentType $type
 * @property CarbonImmutable $effective_from
 */
#[Fillable(['type', 'version', 'title', 'body', 'effective_from', 'is_template'])]
class LegalDocument extends Model
{
    use BelongsToStore;

    /** @use HasFactory<LegalDocumentFactory> */
    use HasFactory;

    public function isEffectiveOn(CarbonImmutable $day): bool
    {
        return $this->effective_from->lessThanOrEqualTo($day);
    }

    protected static function booted(): void
    {
        static::updating(function (): never {
            throw new LogicException('A legal document version cannot change once saved; publish a new version.');
        });
    }

    /** @param  Builder<self>  $query */
    #[Scope]
    protected function effectiveOn(Builder $query, CarbonImmutable $day): void
    {
        $query->whereDate($this->qualifyColumn('effective_from'), '<=', $day->toDateString());
    }

    /** @param  Builder<self>  $query */
    #[Scope]
    protected function upcomingAfter(Builder $query, CarbonImmutable $day): void
    {
        $query->whereDate($this->qualifyColumn('effective_from'), '>', $day->toDateString());
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'type' => LegalDocumentType::class,
            'version' => 'integer',
            'effective_from' => 'immutable_date',
            'is_template' => 'boolean',
        ];
    }
}
