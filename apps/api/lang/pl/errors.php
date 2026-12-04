<?php

return [
    'unauthenticated' => 'Brak poprawnego tokenu. Zaloguj się ponownie.',
    'store_domains' => [
        'one_primary' => 'Dokładnie jedna domena musi być główna.',
    ],
    'store_not_selected' => 'Wybierz sklep nagłówkiem :header.',
    'primary_store' => [
        'cannot_delete' => 'Nie można usunąć sklepu głównego. Najpierw ustaw inny sklep jako główny.',
        'cannot_demote' => 'Sklep główny nie może przestać być główny. Ustaw inny sklep jako główny.',
        'must_be_active' => 'Sklep główny musi być aktywny.',
    ],
    'store_has_orders' => [
        'cannot_delete' => 'Nie można usunąć sklepu, który ma zamówienia. Zamiast tego go wyłącz.',
        'cannot_change_prefix' => 'Nie można zmienić prefiksu numerów zamówień sklepu, który ma już zamówienia.',
    ],
    'category' => [
        'has_children' => 'Kategoria ma podkategorie. Najpierw je przenieś lub usuń.',
        'cycle' => 'Nie można przenieść kategorii do niej samej ani do jej podkategorii.',
        'foreign_store' => 'Kategorie muszą należeć do sklepów, do których przypisano produkt.',
    ],
    'cart' => [
        'changed' => 'Koszyk zmienił się od chwili otwarcia podsumowania (wersja :expected, teraz :actual). Sprawdź go i złóż zamówienie ponownie.',
        'checked_out' => 'To zamówienie zostało już złożone.',
        'empty' => 'Koszyk jest pusty.',
        'product_unavailable' => 'Ten produkt nie jest dostępny w tym sklepie.',
        'product_out_of_stock' => 'Ten produkt jest niedostępny w magazynie.',
    ],
    'address' => [
        'default_required' => 'Wskaż inny adres domyślny zamiast odznaczać ten.',
    ],
    'order' => [
        'invalid_transition' => 'Nie można zmienić statusu zamówienia z „:from” na „:to”.',
    ],
    'page' => [
        'changed' => 'Strona zmieniła się od chwili otwarcia edytora (wersja :expected, teraz :actual). Wczytaj ją ponownie i nanieś zmiany jeszcze raz.',
    ],
    'json' => [
        'object' => 'Pole :attribute musi być obiektem.',
        'too_large' => 'Pole :attribute może mieć co najwyżej :max KB.',
    ],
    'colour' => [
        'violet' => 'Pole :attribute nie może być fioletowe ani lawendowe. Wybierz kolor spoza zakresu odcieni 236–320°.',
    ],
    'password' => [
        'null_bytes' => 'Pole :attribute nie może zawierać bajtów zerowych.',
        'too_long' => 'Pole :attribute może mieć co najwyżej :max bajty.',
    ],
];
