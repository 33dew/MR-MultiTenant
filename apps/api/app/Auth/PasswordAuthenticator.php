<?php

namespace App\Auth;

use Illuminate\Cache\RateLimiter;
use Illuminate\Contracts\Cache\Repository as Cache;
use Illuminate\Contracts\Hashing\Hasher;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

final readonly class PasswordAuthenticator
{
    public const int MAX_ATTEMPTS = 5;

    public const int DECAY_SECONDS = 60;

    public function __construct(
        private RateLimiter $limiter,
        private Hasher $hasher,
        private Cache $cache,
    ) {}

    /**
     * @template TUser of Authenticatable
     *
     * @param  class-string<TUser>  $model
     * @return TUser
     */
    public function authenticate(string $model, string $email, string $password, string $ip): Authenticatable
    {
        $email = mb_strtolower(trim($email));
        $key = 'login:'.class_basename($model).':'.hash('sha256', "{$email}|{$ip}");

        $this->reserveAttempt($key);

        $user = $model::query()->where('email', $email)->first();
        $passwordMatches = $this->hasher->check($password, $user?->getAuthPassword() ?? $this->dummyHash());

        if (! $user instanceof $model || ! $passwordMatches) {
            throw ValidationException::withMessages(['email' => __('auth.failed')]);
        }

        $this->limiter->clear($key);
        $this->rehashIfNeeded($user, $password);

        return $user;
    }

    private function reserveAttempt(string $key): void
    {
        if ($this->limiter->hit($key, self::DECAY_SECONDS) <= self::MAX_ATTEMPTS) {
            return;
        }

        $seconds = $this->limiter->availableIn($key);

        throw new ThrottleRequestsException(
            $this->throttleMessage($seconds),
            headers: ['Retry-After' => $seconds],
        );
    }

    private function throttleMessage(int $seconds): string
    {
        $message = __('auth.throttle', ['seconds' => $seconds]);

        return is_string($message) ? $message : 'auth.throttle';
    }

    private function dummyHash(): string
    {
        $key = 'auth:dummy-hash:'.hash('sha256', (string) json_encode(config('hashing')));

        return $this->cache->rememberForever($key, fn (): string => $this->hasher->make(Str::random(40)));
    }

    private function rehashIfNeeded(Authenticatable $user, string $password): void
    {
        if ($this->hasher->needsRehash($user->getAuthPassword())) {
            $user->forceFill([$user->getAuthPasswordName() => $this->hasher->make($password)])->save();
        }
    }
}
