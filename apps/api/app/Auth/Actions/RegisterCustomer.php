<?php

namespace App\Auth\Actions;

use App\Auth\IssuedToken;
use App\Auth\TokenAbility;
use App\Auth\TokenIssuer;
use App\Mail\CustomerWelcome;
use App\Models\Customer;
use App\Models\Store;
use App\Support\Validation\ValidationMessage;
use Illuminate\Contracts\Hashing\Hasher;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;
use Throwable;

final readonly class RegisterCustomer
{
    public function __construct(
        private Hasher $hasher,
        private TokenIssuer $tokens,
    ) {}

    /**
     * @param  array{email: string, first_name: string, last_name: string, phone: string|null}  $profile
     * @return IssuedToken<Customer>
     */
    public function __invoke(Store $store, array $profile, string $password): IssuedToken
    {
        $token = $this->createAccount($store, $profile, $password);

        try {
            Mail::to($token->user)->queue(CustomerWelcome::for($token->user, $store));
        } catch (Throwable $exception) {
            report($exception);
        }

        return $token;
    }

    /**
     * @param  array{email: string, first_name: string, last_name: string, phone: string|null}  $profile
     * @return IssuedToken<Customer>
     */
    private function createAccount(Store $store, array $profile, string $password): IssuedToken
    {
        try {
            return DB::transaction(function () use ($store, $profile, $password): IssuedToken {
                $customer = new Customer($profile);
                $customer->password = $this->hasher->make($password);
                $customer->registeredStore()->associate($store);
                $customer->save();

                return $this->tokens->issue($customer, TokenAbility::Customer, TokenIssuer::storefrontName($store));
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages([
                'email' => ValidationMessage::for('unique', 'email'),
            ]);
        }
    }
}
