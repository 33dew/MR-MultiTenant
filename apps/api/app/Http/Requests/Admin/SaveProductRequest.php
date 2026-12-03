<?php

namespace App\Http\Requests\Admin;

use App\Enums\Currency;
use App\Enums\ProductStatus;
use App\Models\Product;
use App\Support\Money\Money;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

abstract class SaveProductRequest extends FormRequest
{
    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(): array
    {
        $product = $this->product();
        $presence = $this->creating() ? 'required' : 'sometimes';

        return [
            'name' => [$presence, 'string', 'max:255'],
            'slug' => ['sometimes', 'string', 'max:255', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/', Rule::unique('products', 'slug')->ignore($product)],
            'sku' => [$presence, 'string', 'max:64', Rule::unique('products', 'sku')->ignore($product)],
            'description' => ['sometimes', 'nullable', 'string', 'max:10000'],
            'status' => ['sometimes', Rule::enum(ProductStatus::class)],
            'price' => [$presence, 'integer', 'min:0', 'max:100000000'],
            'stock_quantity' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:1000000'],
            'stores' => ['sometimes', 'array'],
            'stores.*' => ['array:id,is_visible,position'],
            'stores.*.id' => ['required', 'integer', 'distinct', Rule::exists('stores', 'id')],
            'stores.*.is_visible' => ['sometimes', 'boolean'],
            'stores.*.position' => ['sometimes', 'integer', 'min:0', 'max:1000000'],
            'category_ids' => ['sometimes', 'array'],
            'category_ids.*' => ['integer', 'distinct', Rule::exists('categories', 'id')],
        ];
    }

    /** @return array<string, mixed> */
    public function productAttributes(): array
    {
        /** @var array<string, mixed> $validated */
        $validated = $this->validated();
        $attributes = array_intersect_key($validated, array_flip(['name', 'slug', 'sku', 'description', 'status', 'stock_quantity']));

        if ($this->has('price')) {
            $attributes['price'] = Money::of($this->integer('price'), Currency::PLN);
        }

        return $attributes;
    }

    /** @return array<int, array{is_visible: bool, position: int}>|null */
    public function stores(): ?array
    {
        if (! $this->has('stores')) {
            return null;
        }

        /** @var list<array{id: int|string, is_visible?: bool|int|string, position?: int|string}> $stores */
        $stores = $this->validated('stores');

        return collect($stores)
            ->mapWithKeys(fn (array $store): array => [(int) $store['id'] => [
                'is_visible' => filter_var($store['is_visible'] ?? true, FILTER_VALIDATE_BOOL),
                'position' => (int) ($store['position'] ?? 0),
            ]])
            ->all();
    }

    /** @return list<int>|null */
    public function categoryIds(): ?array
    {
        if (! $this->has('category_ids')) {
            return null;
        }

        $ids = $this->input('category_ids');

        return is_array($ids) ? array_values(array_map(fn (mixed $id): int => is_numeric($id) ? (int) $id : 0, $ids)) : [];
    }

    protected function prepareForValidation(): void
    {
        if ($this->creating() && ! $this->filled('slug') && is_string($this->input('name'))) {
            $this->merge(['slug' => Str::slug($this->string('name')->toString())]);
        }
    }

    private function product(): ?Product
    {
        $product = $this->route('product');

        return $product instanceof Product ? $product : null;
    }

    abstract protected function creating(): bool;
}
