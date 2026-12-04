<?php

namespace App\OpenApi;

use App\Enums\PageBlockType;
use App\Pages\PageData;
use Dedoc\Scramble\Extensions\TypeToSchemaExtension;
use Dedoc\Scramble\Support\Generator\ClassBasedReference;
use Dedoc\Scramble\Support\Generator\Reference;
use Dedoc\Scramble\Support\Generator\Types\ArrayType;
use Dedoc\Scramble\Support\Generator\Types\MixedType;
use Dedoc\Scramble\Support\Generator\Types\ObjectType as OpenApiObjectType;
use Dedoc\Scramble\Support\Generator\Types\StringType;
use Dedoc\Scramble\Support\Type\ObjectType;
use Dedoc\Scramble\Support\Type\Type;

final class PageDataToSchema extends TypeToSchemaExtension
{
    public function shouldHandle(Type $type): bool
    {
        return $type instanceof ObjectType && $type->isInstanceOf(PageData::class);
    }

    public function toSchema(Type $type): OpenApiObjectType
    {
        $blockProps = self::props();
        $blockProps->addProperty('id', (new StringType)->setDescription('Unique id of the block on the page.'));
        $blockProps->setRequired(['id']);

        $block = new OpenApiObjectType;
        $block->addProperty('type', $this->openApiTransformer->transform(new ObjectType(PageBlockType::class)));
        $block->addProperty('props', $blockProps);
        $block->setRequired(['type', 'props']);

        $root = new OpenApiObjectType;
        $root->addProperty('props', self::props());
        $root->setRequired(['props']);

        $document = new OpenApiObjectType;
        $document->setDescription('Puck document: page settings in `root.props` and the blocks in `content`, in order.');
        $document->addProperty('root', $root);
        $document->addProperty('content', (new ArrayType)->setItems($block));
        $document->setRequired(['root', 'content']);

        return $document;
    }

    public function reference(ObjectType $type): Reference
    {
        return ClassBasedReference::create('schemas', PageData::class, $this->components);
    }

    private static function props(): OpenApiObjectType
    {
        $props = new OpenApiObjectType;
        $props->additionalProperties(new MixedType);

        return $props;
    }
}
