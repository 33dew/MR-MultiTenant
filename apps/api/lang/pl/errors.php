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
    'legal' => [
        'acceptance_outdated' => 'Regulamin lub polityka prywatności zmieniły się, zanim złożono zamówienie. Przeczytaj aktualne wersje i zaakceptuj je ponownie.',
        'changed' => 'Dokument zmienił się od chwili otwarcia formularza (wersja :expected, teraz :actual). Wczytaj go ponownie i nanieś zmiany jeszcze raz.',
    ],
    'pages' => [
        'too_many_media' => 'Strona może używać co najwyżej :max zdjęć.',
    ],
    'media' => [
        'in_use' => 'Nie można usunąć zdjęcia, bo jest używane: :usages. Najpierw usuń je z tych miejsc.',
        'used_by_product' => 'produkt „:name”',
        'used_by_page' => 'strona „:slug” w sklepie :store',
        'used_by_store_seo' => 'obraz do udostępnień sklepu :store',
        'not_an_image' => 'Pole :attribute musi być zdjęciem JPEG, PNG, WebP lub AVIF.',
        'too_large_dimensions' => 'Zdjęcie w polu :attribute może mieć co najwyżej :max pikseli szerokości i wysokości.',
        'too_many_pixels' => 'Zdjęcie w polu :attribute może mieć co najwyżej :max megapikseli.',
        'damaged' => 'Zdjęcie w polu :attribute jest uszkodzone albo niekompletne.',
        'not_ready' => 'Zdjęcie jest jeszcze przetwarzane albo jego przetwarzanie się nie udało.',
        'not_failed' => 'Ponowić można tylko przetwarzanie, które się nie udało.',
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
