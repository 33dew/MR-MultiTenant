<?php

namespace App\Http\Requests;

use App\Catalogue\ProductFilters;
use App\Enums\ProductAvailability;
use App\Enums\ProductSort;
use App\Stores\CurrentStore;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class ListProductsRequest extends FormRequest
{
    public const int MAX_PER_PAGE = 48;

    public const int MAX_PRICE = 100000000;

    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(): array
    {
        return [
            'category' => [
                'nullable',
                'string',
                Rule::exists('categories', 'slug')->where('store_id', app(CurrentStore::class)->id()),
            ],
            'search' => ['nullable', 'string', 'max:100'],
            'sort' => ['nullable', Rule::enum(ProductSort::class)],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:'.self::MAX_PER_PAGE],
            'slugs' => ['nullable', 'array', 'max:'.self::MAX_PER_PAGE],
            'slugs.*' => ['string', 'max:255'],
            'price_min' => ['nullable', 'integer', 'min:0', 'max:'.self::MAX_PRICE],
            'price_max' => ['nullable', 'integer', 'min:0', 'max:'.self::MAX_PRICE, ...($this->filled('price_min') ? ['gte:price_min'] : [])],
            'availability' => ['nullable', 'array', 'max:3'],
            'availability.*' => ['distinct', Rule::enum(ProductAvailability::class)],
        ];
    }

    public function filters(): ProductFilters
    {
        $search = $this->string('search')->trim()->toString();
        $slugs = $this->slugs();
        $defaultPerPage = $slugs === [] ? 24 : count($slugs);

        return new ProductFilters(
            category: $this->filled('category') ? $this->string('category')->toString() : null,
            search: $search === '' ? null : $search,
            sort: $this->enum('sort', ProductSort::class) ?? ProductSort::Position,
            perPage: $this->filled('per_page') ? $this->integer('per_page') : $defaultPerPage,
            slugs: $slugs,
            priceMin: $this->filled('price_min') ? $this->integer('price_min') : null,
            priceMax: $this->filled('price_max') ? $this->integer('price_max') : null,
            availability: $this->availability(),
        );
    }

    /** @return list<string> */
    private function slugs(): array
    {
        $slugs = array_filter($this->array('slugs'), is_string(...));

        return array_values(array_unique($slugs));
    }

    /** @return list<ProductAvailability> */
    private function availability(): array
    {
        $values = array_filter($this->array('availability'), is_string(...));

        return array_values(array_filter(array_map(ProductAvailability::tryFrom(...), $values)));
    }
}
