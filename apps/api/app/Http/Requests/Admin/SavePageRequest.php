<?php

namespace App\Http\Requests\Admin;

use App\Enums\PageBlockType;
use App\Http\Requests\Concerns\ValidatesBodyOnly;
use App\Pages\PageData;
use App\Rules\JsonObject;
use App\Rules\MaxJsonBytes;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;
use stdClass;

final class SavePageRequest extends FormRequest
{
    use ValidatesBodyOnly;

    /** @return array<string, ValidationRule|array<mixed>|string> */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'version' => ['required', 'integer', 'min:0'],
            'data' => ['required', 'array:root,content', new MaxJsonBytes(config()->integer('shop.pages.max_bytes'))],
            'data.root' => ['sometimes', 'array:props'],
            /** @var array<string, mixed> */
            'data.root.props' => ['sometimes', new JsonObject],
            'data.content' => ['present', 'list', 'max:'.config()->integer('shop.pages.max_blocks')],
            'data.content.*' => ['required', 'array:type,props'],
            'data.content.*.type' => ['required', 'string', Rule::enum(PageBlockType::class)],
            /** @var array<string, mixed> */
            'data.content.*.props' => ['required', new JsonObject],
            'data.content.*.props.id' => ['required', 'string', 'max:100', 'distinct'],
        ];
    }

    /** @return list<\Closure(Validator): void> */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $max = config()->integer('shop.pages.max_media');

                if (count($this->pageData()->mediaIds()) > $max) {
                    $validator->errors()->add('data', __('errors.pages.too_many_media', ['max' => $max]));
                }
            },
        ];
    }

    public function title(): string
    {
        return $this->validatedString('title');
    }

    /** @return int<0, max> */
    public function version(): int
    {
        return max(0, $this->validatedInteger('version'));
    }

    public function pageData(): PageData
    {
        $body = json_decode($this->getContent(), false);

        return PageData::fromDecoded($body instanceof stdClass && isset($body->data) ? $body->data : $this->validated('data'));
    }
}
