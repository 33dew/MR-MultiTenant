<?php

namespace App\Http\Requests\Admin;

use App\Enums\Currency;
use App\Enums\ThemePreset;
use App\Models\Store;
use App\Models\StoreDomain;
use App\Rules\NotVioletColour;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Database\Query\Builder;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

abstract class SaveStoreRequest extends FormRequest
{
    public const string HEX_COLOUR = '/^#[0-9a-f]{6}$/';

    private const string HOST = '/^(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/';

    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(): array
    {
        $store = $this->store();
        $presence = $this->creating() ? 'required' : 'sometimes';

        return [
            'slug' => [$presence, 'string', 'max:64', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/', Rule::unique('stores', 'slug')->ignore($store)],
            'name' => [$presence, 'string', 'max:255'],
            'is_primary' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],
            'currency' => ['sometimes', Rule::enum(Currency::class)->only([Currency::PLN])],
            'locale' => ['sometimes', 'string', 'regex:/^[a-z]{2}(?:-[A-Z]{2})?$/'],
            'order_number_prefix' => [$presence, 'string', 'regex:/^[A-Z0-9]{2,16}$/', Rule::unique('stores', 'order_number_prefix')->ignore($store)],
            'theme' => ['sometimes', 'array:accent,accent_dark,preset'],
            'theme.accent' => ['nullable', 'string', 'regex:'.self::HEX_COLOUR, new NotVioletColour],
            'theme.accent_dark' => ['nullable', 'string', 'regex:'.self::HEX_COLOUR, new NotVioletColour],
            'theme.preset' => ['sometimes', 'required', Rule::enum(ThemePreset::class)],
            'domains' => [$presence, 'array', 'min:1'],
            'domains.*' => ['array:host,is_primary'],
            'domains.*.host' => [
                'required',
                'string',
                'distinct',
                'regex:'.self::HOST,
                Rule::unique('store_domains', 'host')->where(
                    fn (Builder $query) => $store === null ? $query : $query->where('store_id', '!=', $store->id),
                ),
            ],
            'domains.*.is_primary' => ['sometimes', 'boolean'],
        ];
    }

    /** @return list<\Closure(Validator): void> */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                $domains = $this->input('domains');

                if (! is_array($domains) || $validator->errors()->has('domains*')) {
                    return;
                }

                $primaryCount = count(array_filter($domains, fn (mixed $domain): bool => is_array($domain) && filter_var($domain['is_primary'] ?? false, FILTER_VALIDATE_BOOL)));

                if ($primaryCount !== 1) {
                    $validator->errors()->add('domains', __('errors.store_domains.one_primary'));
                }
            },
        ];
    }

    /** @return array<string, mixed> */
    public function storeAttributes(): array
    {
        /** @var array<string, mixed> $validated */
        $validated = $this->validated();
        $attributes = array_diff_key($validated, array_flip(['domains', 'theme']));

        if ($this->has('theme')) {
            /** @var array<string, string|null> $theme */
            $theme = $this->validated('theme');
            $current = $this->store()?->getAttribute('theme');
            $attributes['theme'] = array_merge(is_array($current) ? $current : [], $theme);
        }

        return $attributes;
    }

    /** @return list<array{host: string, is_primary: bool}>|null */
    public function domains(): ?array
    {
        if (! $this->has('domains')) {
            return null;
        }

        /** @var list<array{host: string, is_primary?: bool|int|string}> $domains */
        $domains = $this->validated('domains');

        return array_map(fn (array $domain): array => [
            'host' => $domain['host'],
            'is_primary' => filter_var($domain['is_primary'] ?? false, FILTER_VALIDATE_BOOL),
        ], $domains);
    }

    protected function prepareForValidation(): void
    {
        $domains = $this->input('domains');

        if (is_array($domains)) {
            $this->merge(['domains' => array_map(
                fn (mixed $domain): mixed => is_array($domain) && is_string($domain['host'] ?? null)
                    ? [...$domain, 'host' => StoreDomain::normalizeHost($domain['host'])]
                    : $domain,
                $domains,
            )]);
        }

        $theme = $this->input('theme');

        if (is_array($theme)) {
            $this->merge(['theme' => array_map(fn (mixed $colour): mixed => is_string($colour) ? strtolower($colour) : $colour, $theme)]);
        }
    }

    private function store(): ?Store
    {
        $store = $this->route('store');

        return $store instanceof Store ? $store : null;
    }

    abstract protected function creating(): bool;
}
