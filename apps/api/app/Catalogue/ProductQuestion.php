<?php

namespace App\Catalogue;

final readonly class ProductQuestion implements JsonListItem
{
    public function __construct(
        public string $question,
        public string $answer,
    ) {}

    /** @param  array<mixed>  $data */
    public static function fromArray(array $data): ?static
    {
        $question = $data['question'] ?? null;
        $answer = $data['answer'] ?? null;

        return is_string($question) && is_string($answer) ? new self($question, $answer) : null;
    }

    /** @return array{question: string, answer: string} */
    public function toArray(): array
    {
        return ['question' => $this->question, 'answer' => $this->answer];
    }
}
