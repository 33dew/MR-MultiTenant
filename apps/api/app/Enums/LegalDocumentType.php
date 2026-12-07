<?php

namespace App\Enums;

enum LegalDocumentType: string
{
    case Terms = 'terms';
    case Privacy = 'privacy';
    case Cookies = 'cookies';
    case Returns = 'returns';
    case Shipping = 'shipping';
    case Contact = 'contact';

    public function title(): string
    {
        return match ($this) {
            self::Terms => 'Regulamin sklepu',
            self::Privacy => 'Polityka prywatności',
            self::Cookies => 'Polityka cookies',
            self::Returns => 'Zwroty i reklamacje',
            self::Shipping => 'Dostawa i płatności',
            self::Contact => 'Kontakt',
        };
    }

    /** @return list<self> */
    public static function acceptedAtCheckout(): array
    {
        return [self::Terms, self::Privacy];
    }
}
