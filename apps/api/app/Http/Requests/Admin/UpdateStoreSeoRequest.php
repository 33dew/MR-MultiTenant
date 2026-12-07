<?php

namespace App\Http\Requests\Admin;

use App\Enums\MediaStatus;
use App\Models\Media;
use App\Models\StoreSeoSettings;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class UpdateStoreSeoRequest extends FormRequest
{
    public const int MAX_SOCIAL_LINKS = 10;

    private const array ORGANIZATION_COLUMNS = [
        'name' => 'organization_name',
        'vat_id' => 'vat_id',
        'street_address' => 'street_address',
        'postal_code' => 'postal_code',
        'city' => 'city',
        'country_code' => 'country_code',
        'email' => 'email',
        'phone' => 'phone',
        'social_links' => 'social_links',
    ];

    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(): array
    {
        return [
            'title_template' => ['sometimes', 'nullable', 'string', 'max:120', 'regex:/'.preg_quote(StoreSeoSettings::TITLE_PLACEHOLDER, '/').'/'],
            'meta_description' => ['sometimes', 'nullable', 'string', 'max:500'],
            'og_image_media_id' => ['sometimes', 'nullable', 'integer', Rule::exists(Media::class, 'id')->where('status', MediaStatus::Ready->value)],
            'is_indexable' => ['sometimes', 'boolean'],
            'organization' => ['sometimes', 'array:'.implode(',', array_keys(self::ORGANIZATION_COLUMNS))],
            'organization.name' => ['sometimes', 'nullable', 'string', 'max:255'],
            'organization.vat_id' => ['sometimes', 'nullable', 'string', 'regex:/^[0-9]{10}$/'],
            'organization.street_address' => ['sometimes', 'nullable', 'string', 'max:255'],
            'organization.postal_code' => ['sometimes', 'nullable', 'string', 'max:16'],
            'organization.city' => ['sometimes', 'nullable', 'string', 'max:120'],
            'organization.country_code' => ['sometimes', 'nullable', 'string', 'regex:/^[A-Z]{2}$/'],
            'organization.email' => ['sometimes', 'nullable', 'string', 'max:255', 'email'],
            'organization.phone' => ['sometimes', 'nullable', 'string', 'max:32', 'regex:/^\+?[0-9 ()-]{6,}$/'],
            'organization.social_links' => ['sometimes', 'array', 'max:'.self::MAX_SOCIAL_LINKS],
            'organization.social_links.*' => ['string', 'distinct', 'max:2048', 'url:https'],
        ];
    }

    /** @return array<string, mixed> */
    public function settings(): array
    {
        /** @var array<string, mixed> $validated */
        $validated = $this->validated();
        $settings = array_intersect_key($validated, array_flip(['title_template', 'meta_description', 'og_image_media_id', 'is_indexable']));
        $organization = $validated['organization'] ?? [];

        foreach (is_array($organization) ? $organization : [] as $key => $value) {
            $settings[self::ORGANIZATION_COLUMNS[$key]] = $key === 'social_links' && is_array($value) ? array_values($value) : $value;
        }

        return $settings;
    }

    protected function prepareForValidation(): void
    {
        $organization = $this->input('organization');

        if (! is_array($organization)) {
            return;
        }

        if (is_string($organization['vat_id'] ?? null)) {
            $organization['vat_id'] = preg_replace('/[\s-]+/', '', $organization['vat_id']);
        }

        if (is_string($organization['country_code'] ?? null)) {
            $organization['country_code'] = strtoupper($organization['country_code']);
        }

        $this->merge(['organization' => $organization]);
    }
}
