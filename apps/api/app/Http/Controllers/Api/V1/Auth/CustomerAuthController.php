<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Auth\Actions\RegisterCustomer;
use App\Auth\IssuedToken;
use App\Auth\PasswordAuthenticator;
use App\Auth\TokenAbility;
use App\Auth\TokenIssuer;
use App\Enums\NewsletterSource;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterCustomerRequest;
use App\Http\Resources\CustomerResource;
use App\Http\Resources\CustomerTokenResource;
use App\Models\Customer;
use App\Models\Store;
use App\Newsletter\ConsentContext;
use App\Newsletter\NewsletterOptIn;
use App\Stores\CurrentStore;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;

final class CustomerAuthController extends Controller
{
    public function __construct(
        private readonly CurrentStore $currentStore,
        private readonly TokenIssuer $tokens,
    ) {}

    public function register(RegisterCustomerRequest $request, RegisterCustomer $registerCustomer, NewsletterOptIn $newsletterOptIn): JsonResponse
    {
        $store = $this->currentStore->require();
        $profile = $request->profile();
        $token = $registerCustomer($store, $profile, $request->password());

        if ($request->newsletterConsent()) {
            $newsletterOptIn($store, $profile['email'], NewsletterSource::Registration, ConsentContext::fromRequest($request));
        }

        return (new CustomerTokenResource($token))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function login(LoginRequest $request, PasswordAuthenticator $authenticator): CustomerTokenResource
    {
        $customer = $authenticator->authenticate(Customer::class, $request->email(), $request->password(), (string) $request->ip());

        return new CustomerTokenResource($this->issueToken($customer, $this->currentStore->require()));
    }

    public function logout(#[CurrentUser('customer')] Customer $customer): Response
    {
        $customer->currentAccessToken()->delete();

        return response()->noContent();
    }

    public function me(#[CurrentUser('customer')] Customer $customer): CustomerResource
    {
        return new CustomerResource($customer);
    }

    /** @return IssuedToken<Customer> */
    private function issueToken(Customer $customer, Store $store): IssuedToken
    {
        return $this->tokens->issue($customer, TokenAbility::Customer, TokenIssuer::storefrontName($store));
    }
}
