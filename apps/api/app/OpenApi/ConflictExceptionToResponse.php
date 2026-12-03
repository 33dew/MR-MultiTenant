<?php

namespace App\OpenApi;

use App\Exceptions\ConflictException;
use Dedoc\Scramble\Extensions\ExceptionToResponseExtension;
use Dedoc\Scramble\Support\Generator\Reference;
use Dedoc\Scramble\Support\Generator\Response;
use Dedoc\Scramble\Support\Generator\Schema;
use Dedoc\Scramble\Support\Generator\Types\ObjectType as OpenApiObjectType;
use Dedoc\Scramble\Support\Generator\Types\StringType;
use Dedoc\Scramble\Support\Type\ObjectType;
use Dedoc\Scramble\Support\Type\Type;
use Illuminate\Support\Str;

final class ConflictExceptionToResponse extends ExceptionToResponseExtension
{
    public function shouldHandle(Type $type): bool
    {
        return $type instanceof ObjectType && $type->isInstanceOf(ConflictException::class);
    }

    public function toResponse(Type $type): Response
    {
        $body = new OpenApiObjectType;
        $body->addProperty('message', (new StringType)->setDescription('Why the request conflicts with the current state.'));
        $body->addProperty('reason', (new StringType)->setDescription('Stable code of the rule that was broken, e.g. `cart_changed` or `cart_checked_out`.'));
        $body->setRequired(['message', 'reason']);

        $schema = Schema::fromType($body);
        assert($schema instanceof Schema);

        return Response::make(409)
            ->setDescription('Conflict')
            ->setContent('application/json', $schema);
    }

    public function reference(ObjectType $type): Reference
    {
        return new Reference('responses', Str::start(ConflictException::class, '\\'), $this->components);
    }
}
