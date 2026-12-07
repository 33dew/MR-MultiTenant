<?php

namespace Database\Factories;

use App\Enums\NewsletterSource;
use App\Enums\NewsletterStatus;
use App\Models\NewsletterSubscription;
use App\Models\Store;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<NewsletterSubscription> */
class NewsletterSubscriptionFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'store_id' => Store::factory(),
            'email' => fake()->unique()->safeEmail(),
            'status' => NewsletterStatus::Pending,
            'source' => NewsletterSource::Form,
            'requested_at' => now(),
        ];
    }

    public function confirmed(): static
    {
        return $this->state(fn (): array => ['status' => NewsletterStatus::Confirmed, 'confirmed_at' => now()]);
    }

    public function unsubscribed(): static
    {
        return $this->state(fn (): array => ['status' => NewsletterStatus::Unsubscribed, 'unsubscribed_at' => now()]);
    }
}
