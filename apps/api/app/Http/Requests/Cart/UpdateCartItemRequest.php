<?php

namespace App\Http\Requests\Cart;

use App\Http\Requests\Concerns\ValidatesBodyOnly;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

final class UpdateCartItemRequest extends FormRequest
{
    use ValidatesBodyOnly;

    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(): array
    {
        return [
            'quantity' => ['required', 'integer', 'min:1', 'max:'.config()->integer('shop.cart.max_quantity')],
        ];
    }

    public function quantity(): int
    {
        return $this->validatedInteger('quantity');
    }
}
