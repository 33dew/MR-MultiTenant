<?php

namespace App\Http\Requests\Cart;

use App\Http\Requests\Concerns\ValidatesBodyOnly;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

final class AddCartItemRequest extends FormRequest
{
    use ValidatesBodyOnly;

    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(): array
    {
        return [
            'product_id' => ['required', 'integer', 'min:1'],
            'quantity' => ['required', 'integer', 'min:1', 'max:'.config()->integer('shop.cart.max_quantity')],
        ];
    }

    public function productId(): int
    {
        return $this->validatedInteger('product_id');
    }

    public function quantity(): int
    {
        return $this->validatedInteger('quantity');
    }
}
