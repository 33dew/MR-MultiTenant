<?php

use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

it('summarises validation errors in Polish', function (int $fields, string $expected) {
    app()->setLocale('pl');

    $rules = [];
    foreach (range(1, $fields) as $index) {
        $rules["field_{$index}"] = 'required';
    }

    $message = (new ValidationException(Validator::make([], $rules)))->getMessage();

    expect(str_ends_with($message, $expected))->toBeTrue();
})->with([
    'one more' => [2, '(i jeszcze 1 błąd)'],
    'few more' => [3, '(i jeszcze 2 błędy)'],
    'many more' => [6, '(i jeszcze 5 błędów)'],
]);
