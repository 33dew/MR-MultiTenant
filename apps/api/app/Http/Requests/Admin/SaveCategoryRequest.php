<?php

namespace App\Http\Requests\Admin;

use App\Models\Category;
use App\Stores\CurrentStore;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

abstract class SaveCategoryRequest extends FormRequest
{
    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(): array
    {
        $category = $this->category();
        $presence = $this->creating() ? 'required' : 'sometimes';
        $storeId = app(CurrentStore::class)->id();

        return [
            'name' => [$presence, 'string', 'max:255'],
            'slug' => [
                'sometimes',
                'string',
                'max:255',
                'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                Rule::unique('categories', 'slug')->where('store_id', $storeId)->ignore($category),
            ],
            'parent_id' => ['sometimes', 'nullable', 'integer', Rule::exists('categories', 'id')->where('store_id', $storeId)],
            'position' => ['sometimes', 'integer', 'min:0', 'max:1000000'],
        ];
    }

    /** @return array<string, mixed> */
    public function categoryAttributes(): array
    {
        /** @var array<string, mixed> $validated */
        $validated = $this->validated();

        return array_intersect_key($validated, array_flip(['name', 'slug', 'parent_id', 'position']));
    }

    protected function prepareForValidation(): void
    {
        if ($this->creating() && ! $this->filled('slug') && is_string($this->input('name'))) {
            $this->merge(['slug' => Str::slug($this->string('name')->toString())]);
        }
    }

    private function category(): ?Category
    {
        $category = $this->route('category');

        return $category instanceof Category ? $category : null;
    }

    abstract protected function creating(): bool;
}
