<?php

namespace Tests\Fixtures;

use App\Models\Concerns\BelongsToStore;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * @property int $id
 * @property int $store_id
 * @property string $body
 */
#[Fillable(['store_id', 'body'])]
final class StoreOwnedNote extends Model
{
    use BelongsToStore;

    protected $table = 'test_store_owned_notes';

    public static function createTable(): void
    {
        Schema::create('test_store_owned_notes', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('store_id')->constrained()->cascadeOnDelete();
            $table->string('body');
            $table->timestamps();
        });
    }
}
