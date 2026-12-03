<?php

namespace App\OpenApi;

use App\Auth\TokenAbility;
use Dedoc\Scramble\Contracts\DocumentTransformer;
use Dedoc\Scramble\OpenApiContext;
use Dedoc\Scramble\Support\Generator\OpenApi;
use Dedoc\Scramble\Support\Generator\SecurityScheme;

final class TokenSecuritySchemes implements DocumentTransformer
{
    public function handle(OpenApi $document, OpenApiContext $context): void
    {
        foreach (TokenAbility::cases() as $ability) {
            $scheme = SecurityScheme::http('bearer');
            assert($scheme instanceof SecurityScheme);

            $document->components->addSecurityScheme(
                self::nameFor($ability),
                $scheme->setDescription("Sanctum token issued by the {$ability->value} login."),
            );
        }
    }

    public static function nameFor(TokenAbility $ability): string
    {
        return "{$ability->value}Token";
    }
}
