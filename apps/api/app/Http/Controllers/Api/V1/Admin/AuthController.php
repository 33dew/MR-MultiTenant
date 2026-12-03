<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Auth\PasswordAuthenticator;
use App\Auth\TokenAbility;
use App\Auth\TokenIssuer;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Resources\Admin\UserResource;
use App\Http\Resources\Admin\UserTokenResource;
use App\Models\User;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\Response;

final class AuthController extends Controller
{
    public function login(LoginRequest $request, PasswordAuthenticator $authenticator, TokenIssuer $tokens): UserTokenResource
    {
        $user = $authenticator->authenticate(User::class, $request->email(), $request->password(), (string) $request->ip());

        return new UserTokenResource($tokens->issue($user, TokenAbility::Admin, 'admin'));
    }

    public function logout(#[CurrentUser('admin')] User $user): Response
    {
        $user->currentAccessToken()->delete();

        return response()->noContent();
    }

    public function me(#[CurrentUser('admin')] User $user): UserResource
    {
        return new UserResource($user);
    }
}
